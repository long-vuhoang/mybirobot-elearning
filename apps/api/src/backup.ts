/** Sao lưu và khôi phục cơ sở dữ liệu.
 *    npm run api:backup -- <thư mục>     ghi một tệp mới, đọc thử lại, rồi chỉ giữ 14 tệp gần nhất
 *    npm run api:restore -- <tệp>        đổ vào cơ sở dữ liệu trống. Đã có bảng thì từ chối, không bao giờ ghi đè
 *  Cần DATABASE_URL. Dùng pg_dump trong ảnh Docker của PostgreSQL, để cùng bản với máy chủ mà không phải cài gì.
 *  Tệp sao lưu có họ tên và bài làm của trẻ em, không mã hóa: để nơi chỉ người vận hành đọc được. */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createReadStream, createWriteStream, promises as files } from 'node:fs';
import { join } from 'node:path';
import { promises as streams } from 'node:stream';
import { pathToFileURL } from 'node:url';
import { connect, hasTables } from './db.ts';

const { mkdir, readdir, rename, rm, stat } = files, { pipeline } = streams;
const IMAGE = process.env.POSTGRES_IMAGE ?? 'postgres:18-alpine', KEEP = 14;
/** Chỉ tệp đúng kiểu tên này mới bị dọn. Thứ khác trong thư mục thì không đụng tới. */
const OURS = /^mybirobot-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}Z\.dump$/;

/** Địa chỉ và mật khẩu đi bằng biến môi trường, không nằm trong dòng lệnh, vì ai dùng chung máy cũng xem được dòng lệnh. */
/** Dịch vụ thuê ngoài đòi mã hóa đường truyền. sslmode trong địa chỉ được giữ nguyên, và chứng chỉ thì so với danh sách có sẵn của hệ thống. */
export const accessOf = (url: string): Record<string, string> => { const { hostname, port, username, password, pathname, searchParams } = new URL(url), ssl = searchParams.get('sslmode'); return { ...(ssl && { PGSSLMODE: ssl }), ...(ssl === 'verify-full' && { PGSSLROOTCERT: 'system' }), PGHOST: hostname, PGPORT: port || '5432', PGUSER: decodeURIComponent(username), PGPASSWORD: decodeURIComponent(password), PGDATABASE: decodeURIComponent(pathname.slice(1)) }; };

/** Chạy một lệnh của PostgreSQL. from và to là tệp nối vào đầu vào, đầu ra của nó. */
async function run(url: string, command: string[], { from, to }: { from?: string; to?: string }): Promise<void> {
  const access = accessOf(url), child = spawn('docker', ['run', '--rm', '--interactive', '--network', 'host', ...Object.keys(access).flatMap((name) => ['--env', name]), IMAGE, ...command], { env: { ...process.env, ...access }, stdio: ['pipe', 'pipe', 'pipe'] });
  let complaint = '';
  child.stderr.on('data', (text: Buffer) => { complaint = (complaint + text).slice(-2000); });
  const closed = once(child, 'close') as Promise<[number]>, output = to ? pipeline(child.stdout, createWriteStream(to, { mode: 0o600 })) : pipeline(child.stdout, async (source) => { for await (const _ of source); });
  // Lệnh hỏng sớm thì đầu vào bị đóng. Lý do thật nằm ở complaint, đừng báo lỗi đóng ống.
  const input = from ? pipeline(createReadStream(from), child.stdin).catch(() => undefined) : child.stdin.end();
  const [code] = await closed;
  await Promise.all([output, input]);
  if (code !== 0) throw new Error(`${command[0]} thoát với mã ${code}. ${complaint.trim()}`);
}

/** Trả về đường dẫn tệp vừa ghi. Hỏng giữa chừng thì không để lại tệp trông như dùng được. */
export async function backUp(url: string, folder: string, now = new Date()): Promise<string> {
  await mkdir(folder, { recursive: true, mode: 0o700 });
  const name = `mybirobot-${now.toISOString().slice(0, 19).replaceAll(':', '-')}Z.dump`, path = join(folder, name), draft = `${path}.dang-ghi`;
  try {
    await run(url, ['pg_dump', '--format=custom', '--no-owner', '--no-privileges'], { to: draft });
    // Đọc hết tệp từ đầu tới cuối, để không phải tới lúc mất dữ liệu mới biết tệp hỏng.
    await run(url, ['pg_restore', '--file=/dev/null'], { from: draft });
    await rename(draft, path);
  } catch (error) { await rm(draft, { force: true }); throw error; }
  const old = (await readdir(folder)).filter((one) => OURS.test(one)).sort().slice(0, -KEEP);
  for (const one of old) await rm(join(folder, one));
  return path;
}

export async function restore(url: string, path: string): Promise<void> {
  await stat(path);
  const sql = connect(url);
  try { if (await hasTables(sql)) throw new Error('Cơ sở dữ liệu này đã có bảng. Chỉ khôi phục vào cơ sở dữ liệu trống, để không ghi đè dữ liệu đang dùng.'); } finally { await sql.end({ timeout: 5 }); }
  await run(url, ['pg_restore', '--single-transaction', '--exit-on-error', '--no-owner', '--no-privileges', `--dbname=${accessOf(url).PGDATABASE}`], { from: path });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const say = (text: string): void => { process.stdout.write(`${text}\n`); }, [work, path] = process.argv.slice(2), url = process.env.DATABASE_URL;
  try {
    if (!url) throw new Error('Thiếu DATABASE_URL.');
    if (work === 'backup' && path) { const file = await backUp(url, path); say(`Đã sao lưu và đọc thử: ${file}, ${Math.ceil((await stat(file)).size / 1024)} KB. Thư mục giữ ${KEEP} tệp gần nhất.`); }
    else if (work === 'restore' && path) { await restore(url, path); say('Đã khôi phục xong. Đăng nhập thử rồi mới mở lại cho học sinh.'); }
    else throw new Error('Cách dùng: npm run api:backup -- <thư mục>, hoặc npm run api:restore -- <tệp>');
  } catch (error) { say(error instanceof Error ? error.message : String(error)); process.exitCode = 1; }
}
