/** Chuẩn bị cơ sở dữ liệu: npm run api:setup, thêm -- --demo để có ba học sinh mẫu. */
import { connect, createTables, hasTables } from './db.ts';
import { addDemo, DEMO_PASSWORD, DEMO_SCHOOL, DEMO_STUDENTS } from './demo.ts';

const say = (text: string): void => { process.stdout.write(`${text}\n`); };
const url = process.env.DATABASE_URL;
if (!url) { say('Thiếu DATABASE_URL.'); process.exit(1); }
const sql = connect(url);
try {
  if (await hasTables(sql)) say('Đã có bảng, giữ nguyên.'); else { await createTables(sql); say('Đã tạo bảng.'); }
  if (process.argv.includes('--demo')) { await addDemo(sql); say(`Đã thêm trường ${DEMO_SCHOOL}: ${DEMO_STUDENTS.map(({ username }) => username).join(', ')}. Mật khẩu: ${DEMO_PASSWORD}`); }
} catch (error) {
  say(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally { await sql.end(); }
