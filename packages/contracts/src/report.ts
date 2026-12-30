/** Luật của các màn kết quả cho nhà trường, docs/16. Máy chủ và bản dùng thử dùng chung. Hàm thuần. */
import type { PupilLearning, Watch } from './types.ts';

/** Ít phiếu hơn thì không hiện, để không đoán ra em nào trả lời gì. */
export const FEWEST_VOTES = 5;
/** Lâu không học, đúng ít, hoặc nộp mãi chưa được thì là cần để ý. */
export const IDLE_DAYS = 14, HARD_PERCENT = 50, STUCK_TRIES = 3;
/** Mới trả lời vài câu thì tỉ lệ chưa nói lên điều gì. */
export const FEWEST_ANSWERS = 4;

/** Những lớp được gộp vào kết quả của cả khối. Lớp chưa đủ phiếu thì để ra ngoài: lấy số của khối trừ các lớp khác là ra đúng lớp đó.
 *  Nhiều lớp nhỏ cộng lại đủ phiếu thì gộp chung được, vì trừ ra cũng chỉ được tổng của chúng. */
export function votesToShow<Room extends { votes: number }>(rooms: readonly Room[]): { shown: Room[]; leftOut: Room[] } {
  const voted = rooms.filter(({ votes }) => votes > 0), big = voted.filter(({ votes }) => votes >= FEWEST_VOTES), small = voted.filter(({ votes }) => votes < FEWEST_VOTES);
  return small.reduce((sum, { votes }) => sum + votes, 0) >= FEWEST_VOTES ? { shown: voted, leftOut: [] } : { shown: big, leftOut: small };
}

export const percent = (part: number, whole: number): number | null => (whole ? Math.round((100 * part) / whole) : null);

/** Điều đáng lo nhất trước. now là chương em đang học. */
export function watchOf({ daysAgo, now, stuck }: { daysAgo: number | null; now: { no: number; right: number; answered: number } | null; stuck: { lesson: string; tries: number } | null }): Watch | null {
  if (daysAgo !== null && daysAgo >= IDLE_DAYS) return { why: 'idle', days: daysAgo };
  if (stuck && stuck.tries >= STUCK_TRIES) return { why: 'stuck', ...stuck };
  const share = now && now.answered >= FEWEST_ANSWERS ? percent(now.right, now.answered)! : null;
  return share !== null && share < HARD_PERCENT ? { why: 'hard', percent: share, chapter: now!.no } : null;
}

/** Cần để ý lên đầu, rồi tới em đang học, em học được nhiều trước. Em chưa đăng nhập xuống cuối. */
export const byNeed = (a: PupilLearning, b: PupilLearning): number => Number(!!b.watch) - Number(!!a.watch) || Number(b.signedIn) - Number(a.signedIn) || b.done - a.done || a.displayName.localeCompare(b.displayName, 'vi');
