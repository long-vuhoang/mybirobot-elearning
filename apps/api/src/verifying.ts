/** Chấm bài kiểm định policy. Hàm thuần: so câu trả lời với đáp án của bài và số liệu đã đo của gói policy. Không chạy code nào nên API chấm ngay lúc nộp. */
import type { PolicyVerify, SubmissionPayload, SubmissionStatus, VerifyLesson, VerifyResult, VerifyRule } from 'contracts';
import { starsFrom } from 'scoring';

export interface VerifySource { lesson: VerifyLesson; report: PolicyVerify }
export type VerifyPayload = Extract<SubmissionPayload, { kind: 'verify' }>;
/** Giáo viên đã đọc phần kết luận chưa. undefined là chưa chấm. */
type Teacher = boolean | undefined;
export interface VerifyGrade { stars: number; status: Extract<SubmissionStatus, 'verified' | 'needs_teacher'>; message: string; result: VerifyResult }

/** Mức đầu tiên mà robot ngã quá nửa số lần, chủ dự án chốt ngày 2026-12-29. null khi mức nào cũng còn đi được. */
export const thresholdOf = ({ seeds }: PolicyVerify, { cells }: PolicyVerify['axes'][number]): number | null => cells.find(({ survived }) => survived * 2 < seeds)?.level ?? null;

/** Câu trả lời có thể có trên màn: đúng số lựa chọn, đúng tên điều kiện, đúng một mức trong bảng. Bỏ trống một hàng thì được. */
export const isPossible = ({ lesson, report }: VerifySource, { weakest, thresholds }: VerifyPayload): boolean =>
  weakest < lesson.weakest.options.length && Object.entries(thresholds).every(([fault, level]) => report.axes.some((axis) => axis.fault === fault && (level === null || axis.cells.some((cell) => cell.level === level))));

export function gradeVerify({ lesson, report }: VerifySource, { weakest, thresholds, note }: VerifyPayload, teacher?: Teacher): VerifyGrade {
  const found = weakest === lesson.weakest.choice, right = report.axes.filter((axis) => Object.hasOwn(thresholds, axis.fault) && thresholds[axis.fault] === thresholdOf(report, axis)).length, of = report.axes.length, written = note.trim() !== '';
  const starsWhen = (accepted: boolean): number => {
    const passes: Record<VerifyRule['rule'], boolean> = { weakestFound: found, allThresholdsFound: right === of, teacherAccepted: written && accepted };
    return starsFrom(lesson.stars.map((rules) => rules.every(({ rule }) => passes[rule])));
  };
  const stars = starsWhen(teacher === true);
  // Sao cộng dồn: còn thiếu sao trước thì thầy cô chấm phần viết cũng không thêm được sao nào, nên không đưa vào danh sách chờ.
  const waiting = teacher === undefined && starsWhen(true) > stars;
  return {
    stars, status: waiting ? 'needs_teacher' : 'verified', message: found ? lesson.weakest.correct : lesson.weakest.wrong,
    result: { weakest: found, thresholds: right, of, note: !written ? 'none' : waiting ? 'waiting' : teacher === undefined ? 'held' : teacher ? 'accepted' : 'declined' },
  };
}
