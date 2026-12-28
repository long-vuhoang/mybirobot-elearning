/** Đổi lựa chọn của học sinh thành hàm phần thưởng. Với bài viết code thì chỉ được gọi trong Worker. */
import type { Lab2dLesson, SubmissionPayload } from 'contracts';
import { CARDS, type Reward, weightedReward } from 'lab2d';

export type Lab2dPayload = Extract<SubmissionPayload, { kind: 'lab2d' }>;
/** stuck và unloaded do trang tự phát hiện, các lý do khác do Worker báo. */
export type Problem = { reason: 'syntax' | 'name' | 'threw'; detail: string } | { reason: 'not-number' | 'stuck' | 'unloaded' };

export class RewardProblem extends Error {
  readonly problem: Problem;
  constructor(problem: Problem) { super(problem.reason); this.problem = problem; }
}

const within = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && value >= min && value <= max;
/** Bản nháp nằm trong trình duyệt nên có thể hỏng hoặc của bản web cũ. Không dùng được thì lấy trạng thái đầu của bài. */
export function startPayload(lesson: Lab2dLesson, draft?: unknown): Lab2dPayload {
  const { mode, start } = lesson, saved = (typeof draft === 'object' && draft !== null && (draft as Lab2dPayload).mode === mode ? draft : {}) as { card?: unknown; weights?: { up?: unknown; spin?: unknown; force?: unknown }; code?: unknown };
  if (mode === 'cards') return { kind: 'lab2d', mode, card: CARDS.find(({ id }) => id === saved.card)?.id ?? start.card ?? CARDS[0]!.id };
  if (mode === 'code') return { kind: 'lab2d', mode, code: typeof saved.code === 'string' ? saved.code : start.code ?? '' };
  if (mode !== 'sliders') throw new Error(`Chưa có màn cho chế độ ${mode}`);
  const { up, spin, force } = saved.weights ?? {};
  return { kind: 'lab2d', mode, weights: within(up, 0, 1) && within(spin, -1, 1) && within(force, 0, 1) ? { up, spin, force } : start.weights ?? { up: 0, spin: 0, force: 0 } };
}

export function rewardOf(payload: Lab2dPayload): Reward {
  if (payload.mode === 'cards') return weightedReward(CARDS.find(({ id }) => id === payload.card)!.weights);
  if (payload.mode === 'sliders') return weightedReward(payload.weights);
  return compile(payload.code);
}

function compile(code: string): Reward {
  let build: () => unknown;
  try { build = new Function(`${code}\nreturn reward;`) as () => unknown; } catch (error) { throw new RewardProblem({ reason: 'syntax', detail: messageOf(error) }); }
  const written = guarded(build) as (state: { angle: number; speed: number; torque: number }) => unknown;
  if (typeof written !== 'function') throw new RewardProblem({ reason: 'name', detail: 'reward' });
  // Dùng lại một object: hàm này được gọi hàng triệu lần.
  const state = { angle: 0, speed: 0, torque: 0 };
  const reward: Reward = (angle, speed, torque) => {
    state.angle = angle; state.speed = speed; state.torque = torque;
    const points = written(state);
    // Kiểm tra ở mọi trạng thái: một số NaN là đủ làm hỏng cả bảng Q mà không báo gì.
    if (typeof points !== 'number' || !Number.isFinite(points)) throw new RewardProblem({ reason: 'not-number' });
    return points;
  };
  guarded(() => { for (const [angle, speed, torque] of [[0, 0, 0], [3, 5, 2], [-1, -8, -2]] as const) reward(angle, speed, torque); });
  return reward;
}

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));
function guarded<T>(run: () => T): T { try { return run(); } catch (error) { throw new RewardProblem(problemOf(error)); } }

/** Lỗi bất kỳ trong code học sinh thành lý do nói được bằng tiếng Việt. */
export function problemOf(error: unknown): Problem {
  if (error instanceof RewardProblem) return error.problem;
  // Chrome và Firefox ghi "x is not defined", Safari ghi "Can't find variable: x".
  const missing = error instanceof ReferenceError ? /^Can't find variable: (\S+)|^(\S+) is not defined/.exec(error.message)?.slice(1).find(Boolean) : undefined;
  return missing ? { reason: 'name', detail: missing } : { reason: 'threw', detail: messageOf(error) };
}
