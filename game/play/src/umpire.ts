/** Lời nhắn giữa màn chơi và Worker mô phỏng. */
import type { Call, GameId, Live, Move, Pace } from './rules/index.ts';

export type Ask =
  | { ask: 'open'; game: GameId }
  /** Hết đếm ngược, bắt đầu tính giờ. */
  | { ask: 'go' }
  | { ask: 'again' }
  | { ask: 'move'; move: Move }
  /** Đổi độ khó của lượt sắp tới. */
  | { ask: 'tune'; setting: number }
  | { ask: 'pace'; pace: Pace }
  /** Học sinh chuyển sang tab khác thì dừng, quay lại thì chạy tiếp. */
  | { ask: 'pause'; on: boolean };
export type Tell =
  | { tell: 'ready'; bodies: string[] }
  /** Chỗ đứng mới của robot, thứ tự thân như trong ready. */
  | { tell: 'step'; poses: Float32Array; live: Live }
  | { tell: 'call'; call: Call }
  | { tell: 'error'; message: string };
