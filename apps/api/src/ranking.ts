/** Xếp hạng tuần này trong lớp. Hàm thuần, cùng luật với apps/web/src/data/rank.ts. */
import type { RankRow } from 'contracts';

/** "Nguyễn Hà My" thành "Hà My". Về bạn khác, máy chủ không bao giờ trả họ tên đầy đủ. */
export const shortName = (fullName: string): string => fullName.trim().split(/\s+/).slice(-2).join(' ');

/** Cao xếp trước, bằng XP thì cùng hạng và xếp theo tên. Chưa có XP thì chưa có hạng. */
export function rankRows(students: readonly Omit<RankRow, 'rank'>[]): RankRow[] {
  return [...students].sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name, 'vi'))
    .map((student) => ({ rank: student.xp > 0 ? 1 + students.filter(({ xp }) => xp > student.xp).length : null, ...student }));
}
