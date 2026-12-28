/** Học sinh vừa lên được mấy bậc. Hàm thuần, chỉ dựa vào bảng hiện tại và số XP vừa được cộng, nên bạn khác học thêm cùng lúc cũng không làm sai. */
import type { RankRow } from 'contracts';

export interface Climb {
  /** Các bạn khác, cao xếp trước. */
  others: RankRow[];
  me: RankRow;
  /** Vị trí của mình trong bảng, 0 là trên cùng. to luôn nhỏ hơn from. */
  from: number; to: number;
  rankBefore: number | null; xpBefore: number;
}

/** null khi không vượt được ai và hạng cũng không đổi. */
export function climbOf(rows: readonly RankRow[], gained: number): Climb | null {
  const me = rows.find((row) => row.me), others = rows.filter((row) => !row.me);
  if (!me?.xp || gained <= 0) return null;
  // Bài làm vắt qua 0 giờ thứ Hai thì XP của tuần mới có thể ít hơn phần vừa được cộng.
  const xpBefore = Math.max(0, me.xp - gained), above = (xp: number): number => others.filter((row) => row.xp > xp).length;
  // Bằng XP: trước khi học thì đứng sau các bạn đó, học xong thì đứng trước, để thấy mình vượt lên.
  const from = others.filter((row) => row.xp >= xpBefore).length, to = above(me.xp);
  return to < from ? { others, me, from, to, rankBefore: xpBefore > 0 ? above(xpBefore) + 1 : null, xpBefore } : null;
}

/** Bảng lúc mình đang ở vị trí at. Dọc đường thì hạng là số thứ tự, tới nơi thì là hạng thật. */
export function rowsAt({ others, me, from, to, rankBefore, xpBefore }: Climb, at: number): { me: RankRow; others: RankRow[] } {
  if (at === to) return { me, others };
  const done = (from - at) / (from - to);
  return {
    me: { ...me, rank: at === from ? rankBefore : at + 1, xp: Math.round(xpBefore + (me.xp - xpBefore) * done) },
    others: others.map((row, i) => ({ ...row, rank: row.xp > 0 ? 1 + others.filter(({ xp }) => xp > row.xp).length + (at <= i ? 1 : 0) : null })),
  };
}
