/** Soi tin của Worker trước khi dùng. Code học sinh chạy trong chính Worker đó nên gọi được postMessage, tin nào cũng có thể là giả hoặc hỏng.
 *  Vẽ một tin hỏng là cả màn học trắng. Tin giả mà đúng khuôn thì cho qua: sao ở đây chỉ là sao tạm, máy chủ chấm lại. */
import type { CodeProblem, Env } from 'grading/lab2d';
import type { Report } from './student-training.worker.ts';

/** Số lần thử của mỗi seed, cũng là số vòng tròn nhỏ trên màn. */
const TRIALS = 10;
type Fields = Record<string, unknown>;
const isRecord = (value: unknown): value is Fields => typeof value === 'object' && value !== null;
const areFinite = (...values: unknown[]): boolean => values.every(Number.isFinite);
/** Đường đi nào cũng có ít nhất một điểm, mỗi điểm ba số. */
const isPath = (value: unknown): boolean => Array.isArray(value) && value.length > 0 && value.every((point) => Array.isArray(point) && point.length === 3 && areFinite(...point));

function isRound(value: unknown, env: Env): boolean {
  // Sai số của mạng được phép vô cực: phần thưởng quá lớn làm nó tràn số mà việc học vẫn chạy hết.
  return isRecord(value) && areFinite(value.share, value.games, value.score) && typeof value.loss === 'number' && isRecord(value.play) && value.play.env === env && isPath(value.play.path);
}
function isResult(value: unknown, env: Env): boolean {
  if (!isRecord(value) || value.env !== env || !Array.isArray(value.trials) || value.trials.length !== TRIALS) return false;
  if (env === 'cartpole') return areFinite(value.steps) && value.trials.every(isPath);
  return areFinite(value.wins, value.meanTorque, value.meanSpeed, value.highest) && value.trials.every((trial) => isRecord(trial) && typeof trial.stood === 'boolean' && isPath(trial.path));
}
function isProblem(value: unknown): value is CodeProblem {
  return isRecord(value) && (value.reason === 'not-number' || (['syntax', 'name', 'threw'].includes(value.reason as string) && typeof value.detail === 'string'));
}

/** null khi tin sai khuôn. */
export function readReport(raw: unknown, env: Env): Report | null {
  if (!isRecord(raw)) return null;
  const { kind, round, result, problem } = raw;
  const fits = kind === 'ready' || kind === 'alive' || (kind === 'round' && isRound(round, env)) || (kind === 'done' && isResult(result, env)) || (kind === 'failed' && isProblem(problem));
  return fits ? raw as unknown as Report : null;
}
