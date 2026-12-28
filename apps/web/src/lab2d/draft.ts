/** Trạng thái lúc mở bài: bản nháp còn dùng được, không thì trạng thái đầu của bài. */
import type { Lab2dLesson } from 'contracts';
import { isNetworkFor } from 'contracts/network';
import type { CodeProblem, Lab2dPayload } from 'grading/lab2d';
import { CARDS } from 'lab2d';

/** stuck, strange và unloaded do trang tự phát hiện, các lý do khác do Worker báo. */
export type Problem = CodeProblem | { reason: 'stuck' | 'strange' | 'unloaded' };

const within = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && value >= min && value <= max;
/** Bản nháp nằm trong trình duyệt nên có thể hỏng hoặc của bản web cũ. Không dùng được thì lấy trạng thái đầu của bài. */
export function startPayload(lesson: Lab2dLesson, draft?: unknown): Lab2dPayload {
  const { mode, start, env } = lesson, saved = (typeof draft === 'object' && draft !== null && (draft as Lab2dPayload).mode === mode ? draft : {}) as { card?: unknown; weights?: { up?: unknown; spin?: unknown; force?: unknown }; code?: unknown; network?: unknown };
  if (mode === 'cards') return { kind: 'lab2d', mode, card: CARDS.find(({ id }) => id === saved.card)?.id ?? start.card ?? CARDS[0]!.id };
  if (mode === 'code') {
    const code = typeof saved.code === 'string' ? saved.code : start.code ?? '';
    return { kind: 'lab2d', mode, code, ...(start.network && { network: isNetworkFor(env, saved.network) ? saved.network : start.network }) };
  }
  if (mode !== 'sliders') throw new Error(`Chưa có màn cho chế độ ${mode}`);
  const { up, spin, force } = saved.weights ?? {};
  return { kind: 'lab2d', mode, weights: within(up, 0, 1) && within(spin, -1, 1) && within(force, 0, 1) ? { up, spin, force } : start.weights ?? { up: 0, spin: 0, force: 0 } };
}
