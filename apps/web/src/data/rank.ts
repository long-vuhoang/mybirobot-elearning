/** Xếp hạng trong lớp theo XP của tuần. Hàm thuần; máy chủ thật tính cùng cách từ sổ xp_awards. */
import type { RankRow } from 'contracts';
import { shiftDay } from './streak.ts';

/** Thứ Hai của tuần có ngày day. */
export const mondayOf = (day: string): string => shiftDay(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));

/** Cao xếp trước, bằng XP thì cùng hạng và xếp theo tên. Chưa có XP thì chưa có hạng, nếu không sáng thứ Hai cả lớp đều hạng nhất. */
export function rankRows(students: readonly Omit<RankRow, 'rank'>[]): RankRow[] {
  return [...students].sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name, 'vi'))
    .map((student) => ({ rank: student.xp > 0 ? 1 + students.filter(({ xp }) => xp > student.xp).length : null, ...student }));
}

/** Tên giả, chỉ có ở bản dùng thử. */
const CLASSMATES = ['Bảo Ngọc', 'Gia Hân', 'Đức Anh', 'Khánh Linh', 'Minh Khôi', 'Thảo Vy', 'Tuấn Kiệt', 'Phương Nhi', 'Hoàng Nam', 'Quỳnh Chi', 'Nhật Minh', 'Thanh Trúc', 'Việt Hoàng', 'Ngọc Diệp', 'Hải Đăng'];
/** Bạn cùng lớp giả. XP cố định trong cả tuần, sang tuần thì đổi. */
export function fakeClassmates(className: string, monday: string): Omit<RankRow, 'rank'>[] {
  return CLASSMATES.map((name) => {
    let hash = 2166136261;
    for (const letter of `${className}.${name}.${monday}`) hash = Math.imul(hash ^ letter.codePointAt(0)!, 16777619) >>> 0;
    // Bỏ các bit thấp, chúng gần giống nhau giữa các tên.
    return { name, xp: ((hash >>> 12) % 45) * 5, me: false };
  });
}
