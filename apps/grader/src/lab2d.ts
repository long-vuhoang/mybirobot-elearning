/** Chấm bài 2D bằng cách huấn luyện lại từ đầu với cùng seed, rồi tự đo.
 *  Bài viết code: container chạy hàm của học sinh và chỉ gửi ra các điểm thưởng theo thứ tự. Ở đây huấn luyện lại lần nữa bằng đúng những số đó.
 *  Vậy số đo không bao giờ lấy từ nơi có code học sinh. Gửi số giả thì cũng chỉ là đổi phần thưởng, việc học và việc thử vẫn chạy ở đây. */
import type { Lab2dLesson, NetworkSettings } from 'contracts';
import { isNetworkFor } from 'contracts/network';
import { type CodeProblem, type Env, grade, type Lab2dPayload, type SeedResult, training } from 'grading/lab2d';
import { CARDS, CARTPOLE_SETTINGS, finish, PENDULUM_SETTINGS, trainCart, trainPendulum } from 'lab2d';
import { openSandbox, SandboxLost, type Stopped, steady } from './sandbox.ts';
import type { Verdict } from './verdict.ts';

/** Huấn luyện một seed trong container tốn một tới bốn giây. */
const WALL_LIMIT_MS = 45_000;
const REFUSED: { [R in CodeProblem['reason']]: (detail: string) => string } = {
  syntax: (detail) => `Code viết sai cú pháp: ${detail}`,
  name: (detail) => `Không có gì tên là "${detail}".`,
  threw: (detail) => `Lỗi trong code: ${detail}`,
  'not-number': () => 'Hàm phải trả về một con số ở mọi trạng thái.',
};
const STOPPED: Record<Stopped, string> = { timeout: 'Hàm phần thưởng chạy quá lâu trên máy chủ.', exited: 'Chương trình dừng đột ngột.', lost: 'Chương trình dừng đột ngột.', broken: 'Chương trình gửi dữ liệu lạ cho máy chấm.' };
/** Bài nộp hỏng do học sinh. Lỗi khác là máy chấm hỏng. */
class Refused extends Error {}

const average = (values: number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length;
type Measures = Parameters<typeof grade>[1][number];

/** Huấn luyện bằng danh sách điểm thưởng ghi sẵn. Danh sách thiếu hay thừa một số là không phải của lần huấn luyện này. */
export function replay(env: Env, rewards: readonly number[], seed: number, network?: NetworkSettings): Measures {
  let at = 0;
  const next = (): number => { const points = rewards[at++]; if (points === undefined) throw new Refused(STOPPED.broken); return points; };
  const measured = ((): Measures => {
    if (env === 'cartpole') return { env, steps: average(finish(trainCart(next, seed, network ?? CARTPOLE_SETTINGS)).result.map((path) => path.length)) };
    const trials = finish(trainPendulum(next, seed, network ?? PENDULUM_SETTINGS)).result;
    return { env, wins: trials.filter(({ stood }) => stood).length, meanTorque: average(trials.flatMap(({ path }) => path).map(([, , torque]) => Math.abs(torque))) };
  })();
  if (at !== rewards.length) throw new Refused(STOPPED.broken);
  return measured;
}

/** Chạy hàm phần thưởng của học sinh trong container. */
const rewardsFrom = (env: Env, payload: Lab2dPayload, seed: number): Promise<number[]> => steady((last) => attempt(env, payload, seed, last));
async function attempt(env: Env, payload: Lab2dPayload, seed: number, last: boolean): Promise<number[]> {
  const room = await openSandbox();
  const result = await room.talk<number[] | Refused>({ kind: 'train', env, payload, seed }, ({ kind, rewards, problem }) => {
    if (kind === 'trained' && Array.isArray(rewards) && rewards.every((points) => typeof points === 'number' && Number.isFinite(points))) return rewards as number[];
    const { reason, detail } = (problem ?? {}) as { reason?: unknown; detail?: unknown };
    const say = kind === 'refused' && typeof reason === 'string' && Object.hasOwn(REFUSED, reason) ? REFUSED[reason as CodeProblem['reason']] : null;
    return new Refused(say ? say(String(typeof detail === 'string' ? detail : '').slice(0, 300)) : STOPPED.broken);
  }, WALL_LIMIT_MS);
  if ('stopped' in result && result.stopped === 'lost' && !last) throw new SandboxLost();
  if ('stopped' in result) throw new Refused(STOPPED[result.stopped]);
  if (result.value instanceof Refused) throw result.value;
  return result.value;
}

export async function gradeLab2d(lesson: Lab2dLesson, payload: Lab2dPayload): Promise<Verdict> {
  const { env, seeds } = lesson, network = payload.mode === 'code' ? payload.network : undefined;
  if (payload.mode !== lesson.mode) return { stars: 0, message: 'Bài nộp không đúng kiểu của bài này.' };
  if (payload.mode === 'cards' && !CARDS.some(({ id }) => id === payload.card)) return { stars: 0, message: 'Không có thẻ phần thưởng này.' };
  // Schema chỉ biết mọi mức có thể có, không biết mức nào thuộc môi trường nào. Bài không có núm chỉnh thì không được gửi kèm.
  if (network && !(lesson.start.network && isNetworkFor(env, network))) return { stars: 0, message: 'Mức của mạng nơ-ron không có trong bài này.' };
  try {
    const results: Measures[] = [];
    if (payload.mode === 'code') {
      const recorded = await Promise.all(seeds.map((seed) => rewardsFrom(env, payload, seed)));
      for (const [i, seed] of seeds.entries()) results.push(replay(env, recorded[i]!, seed, network));
    } else {
      for (const seed of seeds) { const run = training(env, payload, seed); let step = run.next(); while (!step.done) step = run.next(); results.push(step.value satisfies SeedResult); }
    }
    return { stars: grade(lesson, results).stars, message: '' };
  } catch (error) { if (error instanceof Refused) return { stars: 0, message: error.message }; throw error; }
}
