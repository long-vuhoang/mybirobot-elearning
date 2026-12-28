/** Đổi lựa chọn của học sinh thành hàm phần thưởng. Với bài viết code thì chạy thẳng code đó, nên chỉ được gọi trong Worker ở trình duyệt hoặc trong tiến trình cách ly ở máy chủ. */
import type { SubmissionPayload } from 'contracts';
import { CARDS, type CartReward, type Reward, weightedReward } from 'lab2d';

export type Lab2dPayload = Extract<SubmissionPayload, { kind: 'lab2d' }>;
/** Code của học sinh hỏng ở đâu. */
export type CodeProblem = { reason: 'syntax' | 'name' | 'threw'; detail: string } | { reason: 'not-number' };

export class RewardProblem extends Error {
  readonly problem: CodeProblem;
  constructor(problem: CodeProblem) { super(problem.reason); this.problem = problem; }
}

export function pendulumRewardOf(payload: Lab2dPayload): Reward {
  if (payload.mode === 'cards') return weightedReward(CARDS.find(({ id }) => id === payload.card)!.weights);
  if (payload.mode === 'sliders') return weightedReward(payload.weights);
  // Dùng lại một object: hàm này được gọi hàng trăm nghìn lần.
  const state = { angle: 0, speed: 0, torque: 0 }, points = compile(payload.code, state);
  const reward: Reward = (angle, speed, torque) => { state.angle = angle; state.speed = speed; state.torque = torque; return points(); };
  guarded(() => { for (const [angle, speed, torque] of [[0, 0, 0], [3, 5, 2], [-1, -8, -2]] as const) reward(angle, speed, torque); });
  return reward;
}
export function cartRewardOf(payload: Lab2dPayload): CartReward {
  if (payload.mode !== 'code') throw new Error(`Xe đẩy chưa có chế độ ${payload.mode}`);
  const state = { position: 0, speed: 0, angle: 0, spin: 0, force: 0 }, points = compile(payload.code, state);
  const reward: CartReward = (position, speed, angle, spin, force) => { state.position = position; state.speed = speed; state.angle = angle; state.spin = spin; state.force = force; return points(); };
  guarded(() => { reward(0, 0, 0, 0, 10); reward(-1, 2, 0.2, -1, -10); });
  return reward;
}

/** Dịch hàm reward của học sinh. Hàm trả về cho điểm của trạng thái đang nằm trong state. */
function compile(code: string, state: object): () => number {
  let build: () => unknown;
  try { build = new Function(`${code}\nreturn reward;`) as () => unknown; } catch (error) { throw new RewardProblem({ reason: 'syntax', detail: messageOf(error) }); }
  const written = guarded(build) as (state: object) => unknown;
  if (typeof written !== 'function') throw new RewardProblem({ reason: 'name', detail: 'reward' });
  return () => {
    const points = written(state);
    // Kiểm tra ở mọi trạng thái: một số NaN là đủ làm hỏng cả mạng mà không báo gì.
    if (typeof points !== 'number' || !Number.isFinite(points)) throw new RewardProblem({ reason: 'not-number' });
    return points;
  };
}

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));
function guarded<T>(run: () => T): T { try { return run(); } catch (error) { throw new RewardProblem(problemOf(error)); } }

/** Lỗi bất kỳ trong code học sinh thành lý do nói được bằng tiếng Việt. */
export function problemOf(error: unknown): CodeProblem {
  if (error instanceof RewardProblem) return error.problem;
  // Chrome và Firefox ghi "x is not defined", Safari ghi "Can't find variable: x".
  const missing = error instanceof ReferenceError ? /^Can't find variable: (\S+)|^(\S+) is not defined/.exec(error.message)?.slice(1).find(Boolean) : undefined;
  return missing ? { reason: 'name', detail: missing } : { reason: 'threw', detail: messageOf(error) };
}
