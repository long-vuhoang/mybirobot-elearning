/** Chấm bài kiểm định cho bản dùng thử. Đáp án thật chỉ có ở máy chủ, nên ở đây suy ra từ chính bảng số liệu: điều kiện ngã sớm nhất. Cách chấm thật ở apps/api/src/verifying.ts. */
import type { PolicyVerify, Submission, SubmissionPayload, VerifyTask } from 'contracts';

/** Số liệu của gói policy như trình duyệt nhận được: không có chương trình đo, chỉ có số giây mỗi lần đi. tools/public-content.ts tạo ra dạng này. */
export type PolicyReport = Omit<PolicyVerify, 'program'> & { seconds: number | null };
export interface VerifyFile { task: VerifyTask; report: PolicyReport }
type Axis = PolicyVerify['axes'][number];

/** Vị trí của mức đầu tiên mà robot ngã quá nửa số lần, -1 khi không có. */
const edgeOf = ({ seeds }: PolicyReport, { cells }: Axis): number => cells.findIndex(({ survived }) => survived * 2 < seeds);

export function gradeFake({ task, report }: VerifyFile, { weakest, thresholds, note }: Extract<SubmissionPayload, { kind: 'verify' }>): Pick<Submission, 'stars' | 'status' | 'message' | 'verify'> {
  const lasts = (axis: Axis): number => { const edge = edgeOf(report, axis); return edge < 0 ? axis.cells.length : edge; };
  const first = report.axes.reduce((soonest, axis) => (lasts(axis) < lasts(soonest) ? axis : soonest)), found = task.weakest.options[weakest] === first.label;
  const right = report.axes.filter((axis) => Object.hasOwn(thresholds, axis.fault) && thresholds[axis.fault] === (axis.cells[edgeOf(report, axis)]?.level ?? null)).length, of = report.axes.length;
  const stars = !found ? 0 : right < of ? 1 : 2, written = note.trim() !== '', waiting = written && stars === 2;
  return {
    stars, status: waiting ? 'needs_teacher' : 'verified', message: found ? 'Đúng. Trong bảng, đây là hàng robot bắt đầu ngã sớm nhất.' : 'Điều kiện này còn chịu được nhiều mức. Tìm hàng bị ngã sớm hơn.',
    verify: { weakest: found, thresholds: right, of, note: !written ? 'none' : waiting ? 'waiting' : 'held' },
  };
}
