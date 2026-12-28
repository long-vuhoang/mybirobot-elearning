/** Trường và học sinh mẫu, giống bản dùng thử của web. Không phải người thật. */
import type { Sql } from './db.ts';
import { hashPassword } from './password.ts';

export const DEMO_SCHOOL = 'THU', DEMO_PASSWORD = 'robot-thu-nghiem';
export const DEMO_STUDENTS = [
  { name: 'Trần Minh An', username: 'minhan.5a', className: '5A', grade: 5 },
  { name: 'Nguyễn Hà My', username: 'hamy.8a', className: '8A', grade: 8 },
  { name: 'Lê Quang Huy', username: 'quanghuy.11b', className: '11B', grade: 11 },
] as const;

/** Học sinh mẫu coi như đã xem phần chào, để vào là thấy ngay web. Muốn xem thì dùng --first-login ở setup.ts. Mật khẩu mẫu ai cũng biết, nên chỉ thêm vào cơ sở dữ liệu chưa có trường nào. */
export async function addDemo(sql: Sql): Promise<void> {
  const hash = await hashPassword(DEMO_PASSWORD);
  await sql.begin(async (tx) => {
    if ((await tx`select 1 from schools limit 1`).length) throw new Error('Cơ sở dữ liệu đã có trường, không thêm tài khoản mẫu.');
    const [school] = await tx<{ id: string }[]>`insert into schools (code, name) values (${DEMO_SCHOOL}, 'Trường dùng thử') returning id`;
    for (const { name, username, className, grade } of DEMO_STUDENTS) {
      const [room] = await tx<{ id: string }[]>`insert into classes (school_id, name, grade, school_year) values (${school!.id}, ${className}, ${grade}, '2026-2027') returning id`;
      await tx`insert into users (school_id, class_id, role, username, display_name, password_hash, must_change_password, seen) values (${school!.id}, ${room!.id}, 'student', ${username}, ${name}, ${hash}, false, '{welcome,tour}')`;
    }
  });
}
