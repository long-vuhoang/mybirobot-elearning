/** Soạn thư từ một góp ý. Hàm thuần, không gửi gì. */
import { type Feedback, feedbackSchema } from 'contracts';

export const KINDS: Record<Feedback['kind'], string> = { bug: 'Lỗi', content: 'Nội dung', experience: 'Trải nghiệm' };
export const ROLES: Record<Feedback['role'], string> = { student: 'Học sinh', teacher: 'Giáo viên', tester: 'Người thử' };
/** Đủ cho 2.000 chữ tiếng Việt. */
export const MAX_BYTES = 12_000;

/** Đọc nội dung gửi lên. Sai khuôn thì trả về null, không ném lỗi. */
export function readFeedback(body: string): Feedback | null {
  try { const { data } = feedbackSchema.safeParse(JSON.parse(body)); return data ?? null; } catch { return null; }
}
const oneLine = (text: string): string => text.replace(/\s+/g, ' ').trim();
export function compose({ kind, role, text, screen, detail, address, device }: Feedback): { subject: string; text: string } {
  return {
    subject: `[MyBiRobot] ${KINDS[kind]}: ${oneLine(screen)}`.slice(0, 150),
    text: [text.trim(), '', '-----', `Loại: ${KINDS[kind]}`, `Người gửi: ${ROLES[role]}`, `Màn: ${oneLine(screen)}`, ...(detail ? [`Đang hiện: ${oneLine(detail)}`] : []), `Địa chỉ: ${oneLine(address)}`, `Máy: ${oneLine(device)}`].join('\n'),
  };
}
