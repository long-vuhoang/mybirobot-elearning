/** Phần tính toán của màn Kiểm định. Không chấm gì ở đây: đúng hay sai do máy chủ nói. */
import type { PolicyVerify, Submission, SubmissionPayload, VerifyResult, VerifyTask } from 'contracts';
import { formatNumber as num } from '../lang/index.ts';
import type { LabResult } from './remark.ts';
import { TEXT } from './text.ts';

export type VerifyPayload = Extract<SubmissionPayload, { kind: 'verify' }>;
/** Số liệu của gói policy như trình duyệt nhận được. seconds: mỗi lần đi dài mấy giây. */
export type Report = Omit<PolicyVerify, 'program'> & { seconds: number | null };
type Axis = Report['axes'][number];

/** Gói policy ghi phần trăm dưới dạng tỉ lệ: 0,6 là 60%. */
export const levelText = ({ unit }: Pick<Axis, 'unit'>, level: number): string => (unit === '%' ? `${num(level * 100, 0)}%` : unit ? `${num(level, 2)} ${unit}` : num(level, 2));
/** Xanh từ 9 lần, vàng từ 1 tới 8, đỏ là ngã hết, theo docs/05. */
export const heatOf = (survived: number, seeds: number): 'good' | 'mid' | 'bad' => (survived >= seeds * 0.9 ? 'good' : survived > 0 ? 'mid' : 'bad');

export const LAST_STEP = 3;
export interface Answers { step: number; weakest: number | null; /** null: học sinh chọn "Không ngã". Không có khóa: chưa chọn. */ thresholds: Record<string, number | null>; note: string }

/** Bản nháp có thể của bản web cũ hoặc của gói policy cũ, nên phần nào không còn hợp thì bỏ phần đó. */
export function readAnswers(draft: unknown, { weakest: { options } }: VerifyTask, { axes }: Pick<Report, 'axes'>): Answers {
  const saved = (draft ?? {}) as Partial<Record<keyof Answers, unknown>>, levels = (saved.thresholds ?? {}) as Record<string, unknown>;
  const weakest = typeof saved.weakest === 'number' && options[saved.weakest] !== undefined ? saved.weakest : null;
  return {
    weakest, note: typeof saved.note === 'string' ? saved.note : '',
    // Chưa trả lời câu đầu thì luôn bắt đầu ở câu đầu.
    step: weakest !== null && (saved.step === 2 || saved.step === LAST_STEP) ? saved.step : 1,
    thresholds: Object.fromEntries(axes.flatMap(({ fault, cells }) => { const level = Object.hasOwn(levels, fault) ? levels[fault] : undefined; return level === null || cells.some((cell) => cell.level === level) ? [[fault, level as number | null]] : []; })),
  };
}

export function resultOfVerify({ stars, message, verify }: Pick<Submission, 'stars' | 'message' | 'verify'>): LabResult {
  const say = TEXT.verify.result, { weakest, thresholds, of, note }: VerifyResult = verify!;
  return {
    stars, title: stars > 0 ? say.found : say.notFound, closing: message,
    lines: [
      { label: say.weakest, value: weakest ? say.right : say.wrong, passed: weakest },
      { label: say.thresholds, value: say.rightOf(thresholds, of), passed: thresholds === of },
      { label: say.note, value: say.notes[note], passed: note === 'accepted' },
    ],
  };
}
