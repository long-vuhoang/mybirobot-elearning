/** Chuẩn bị cơ sở dữ liệu: npm run api:setup, thêm -- --demo để có ba học sinh mẫu.
 *  -- --first-login hamy.8a cho một học sinh mẫu trở lại như chưa đăng nhập lần nào, để xem màn đặt mật khẩu và phần chào. */
import { connect, createTables, hasTables, upgrade } from './db.ts';
import { addDemo, DEMO_PASSWORD, DEMO_SCHOOL, DEMO_STUDENTS } from './demo.ts';
import { hashPassword } from './password.ts';

const say = (text: string): void => { process.stdout.write(`${text}\n`); };
const url = process.env.DATABASE_URL;
if (!url) { say('Thiếu DATABASE_URL.'); process.exit(1); }
const sql = connect(url);
try {
  if (await hasTables(sql)) { await upgrade(sql); say('Đã có bảng, giữ nguyên dữ liệu.'); } else { await createTables(sql); say('Đã tạo bảng.'); }
  if (process.argv.includes('--demo')) { await addDemo(sql); say(`Đã thêm trường ${DEMO_SCHOOL}: ${DEMO_STUDENTS.map(({ username }) => username).join(', ')}. Mật khẩu: ${DEMO_PASSWORD}`); }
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
