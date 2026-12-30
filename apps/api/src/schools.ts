/** Tạo trường và tài khoản quản trị của trường. Chỉ chạy bằng lệnh trên máy chủ, không có đường dẫn API nào tới đây. */
import { tidy } from 'contracts/roster';
import type { Sql, Tx } from './db.ts';
import { firstPassword, hashPassword } from './password.ts';

/** Tên đăng nhập của học sinh luôn kết thúc bằng số, nên không bao giờ trùng tên này. */
export const ADMIN_USERNAME = 'quantri';
const ADMIN_NAME = 'Quản trị trường', LONGEST_NAME = 200;

export interface SchoolAccount { code: string; name: string; username: string; /** null: trường đã có quản trị từ trước, không đổi gì. */ password: string | null }

const codeOf = (text: string): string => {
  const code = text.trim().toUpperCase();
  if (!/^[A-Z0-9]{3,12}$/.test(code)) throw new Error(`Mã trường "${text}" không hợp lệ. Cần 3 tới 12 chữ cái không dấu hoặc số, ví dụ NGUYENDU.`);
  return code;
};
/** Mọi việc thêm lớp hay tài khoản vào một trường đều giữ khóa này, để làm lần lượt và không sinh hai tên đăng nhập trùng nhau. */
export const lockSchool = (tx: Tx, code: string) => tx`select pg_advisory_xact_lock(hashtextextended(${`truong/${code}`}, 0))`;
const adminOf = async (tx: Tx, schoolId: string): Promise<{ id: string; username: string } | undefined> => (await tx<{ id: string; username: string }[]>`select id, username from users where school_id = ${schoolId} and role = 'school_admin'`)[0];
const schoolOf = async (tx: Tx, code: string): Promise<{ id: string; name: string } | undefined> => (await tx<{ id: string; name: string }[]>`select id, name from schools where code = ${code}`)[0];

/** Tạo trường chưa có, và quản trị nếu trường chưa có ai. Chạy lại thì giữ nguyên mọi thứ, kể cả tên trường. */
export async function addSchool(sql: Sql, givenCode: string, givenName: string): Promise<SchoolAccount> {
  const code = codeOf(givenCode), name = tidy(givenName);
  if (!name || name.length > LONGEST_NAME) throw new Error('Cần tên trường, dài nhất 200 chữ.');
  const password = firstPassword(), hash = await hashPassword(password);
  return sql.begin(async (tx) => {
    await lockSchool(tx, code);
    const school = await schoolOf(tx, code) ?? (await tx<{ id: string; name: string }[]>`insert into schools (code, name) values (${code}, ${name}) returning id, name`)[0]!, admin = await adminOf(tx, school.id);
    if (admin) return { code, name: school.name, username: admin.username, password: null };
    await tx`insert into users (school_id, role, username, display_name, password_hash) values (${school.id}, 'school_admin', ${ADMIN_USERNAME}, ${ADMIN_NAME}, ${hash})`;
    return { code, name: school.name, username: ADMIN_USERNAME, password };
  });
}

/** Quản trị quên mật khẩu. Không thu email nên không có cách tự đặt lại. */
export async function resetAdmin(sql: Sql, givenCode: string): Promise<SchoolAccount> {
  const code = codeOf(givenCode), password = firstPassword(), hash = await hashPassword(password);
  return sql.begin(async (tx) => {
    await lockSchool(tx, code);
    const school = await schoolOf(tx, code), admin = school && await adminOf(tx, school.id);
    if (!school || !admin) throw new Error(school ? `Trường ${code} chưa có quản trị. Tạo bằng --add-school.` : `Không có trường ${code}.`);
    await tx`update users set password_hash = ${hash}, must_change_password = true where id = ${admin.id}`;
    // Ai đang ngồi trong tài khoản này cũng phải ra.
    await tx`delete from sessions where user_id = ${admin.id}`;
    // Quên mật khẩu thì thường đã gõ sai tới lúc bị chặn 15 phút.
    await tx`delete from login_tries where account in (${`${code}/${admin.username}`}, ${`doi-mat-khau/${admin.id}`})`;
    await tx`insert into audit_log (actor_id, action, target) values (null, 'reset_password', ${admin.id})`;
    return { code, name: school.name, username: admin.username, password };
  });
}
