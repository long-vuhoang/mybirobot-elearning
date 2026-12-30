/** Chuẩn bị cơ sở dữ liệu: npm run api:setup, thêm -- --demo để có ba học sinh mẫu.
 *  -- --first-login hamy.8a cho một học sinh mẫu trở lại như chưa đăng nhập lần nào, để xem màn đặt mật khẩu và phần chào.
 *  -- --add-school NGUYENDU "THCS Nguyễn Du" tạo trường và tài khoản quản trị. Chạy lại không tạo trùng.
 *  -- --reset-admin NGUYENDU cấp mật khẩu mới cho quản trị quên mật khẩu.
 *  Mật khẩu chỉ in ra đúng một lần. */
import { connect, createTables, hasTables, upgrade } from './db.ts';
import { addDemo, DEMO_PASSWORD, DEMO_SCHOOL, DEMO_STUDENTS } from './demo.ts';
import { hashPassword } from './password.ts';
import { addSchool, resetAdmin, type SchoolAccount } from './schools.ts';

const say = (text: string): void => { process.stdout.write(`${text}\n`); };
/** Những chữ đứng sau một lệnh, null khi không gọi lệnh đó. */
const after = (flag: string): string[] | null => { const at = process.argv.indexOf(flag); return at < 0 ? null : process.argv.slice(at + 1); };
const tell = ({ code, name, username, password }: SchoolAccount): void => say(password ? `Đã cấp tài khoản quản trị cho ${name}. Mã trường: ${code}. Tên đăng nhập: ${username}. Mật khẩu: ${password}\nChép lại ngay, mật khẩu này không xem lại được. Lần đăng nhập đầu phải đổi.` : `${name} (${code}) đã có quản trị ${username}, không đổi gì. Quên mật khẩu thì dùng --reset-admin ${code}.`);
const url = process.env.DATABASE_URL;
if (!url) { say('Thiếu DATABASE_URL.'); process.exit(1); }
const sql = connect(url);
try {
  if (await hasTables(sql)) { await upgrade(sql); say('Đã có bảng, giữ nguyên dữ liệu.'); } else { await createTables(sql); say('Đã tạo bảng.'); }
  if (process.argv.includes('--demo')) { await addDemo(sql); say(`Đã thêm trường ${DEMO_SCHOOL}: ${DEMO_STUDENTS.map(({ username }) => username).join(', ')}. Mật khẩu: ${DEMO_PASSWORD}`); }
  const school = after('--add-school'), forgot = after('--reset-admin');
  if (school) tell(await addSchool(sql, school[0] ?? '', school[1] ?? ''));
  if (forgot) tell(await resetAdmin(sql, forgot[0] ?? ''));
  const at = process.argv.indexOf('--first-login'), username = at < 0 ? undefined : process.argv[at + 1];
  if (at >= 0) {
    const { count } = await sql`update users set must_change_password = true, seen = '{}', password_hash = ${await hashPassword(DEMO_PASSWORD)} where username = ${username ?? ''} and school_id = (select id from schools where code = ${DEMO_SCHOOL} and name = 'Trường dùng thử')`;
    if (!count) throw new Error(`Không có học sinh mẫu ${username ?? ''}.`);
    say(`${username} phải đặt mật khẩu mới. Mật khẩu hiện tại: ${DEMO_PASSWORD}`);
  }
} catch (error) {
  say(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally { await sql.end(); }
