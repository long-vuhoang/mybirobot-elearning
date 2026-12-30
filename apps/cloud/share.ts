/** Bật cả bộ trên máy này rồi in ra một địa chỉ để người khác vào thử: npm run share. Chỉ dùng với tài khoản mẫu.
 *    npm run share              có địa chỉ tạm trên mạng, mỗi lần bật là một địa chỉ khác
 *    npm run share -- --local   chỉ mở trên máy này
 *    npm run share -- --new-admin   quên mật khẩu quản trị thì cấp lại
 *  Ctrl+C là tắt hết và địa chỉ hết dùng được. Dữ liệu còn nguyên cho lần sau, nằm trong ổ Docker mybirobot-thu-nha.
 *  Không dùng cho học sinh thật: máy chấm nằm chung máy với cơ sở dữ liệu, trái với docs/02. */
import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { promises as dns } from 'node:dns';
import { join } from 'node:path';
import { preview } from 'vite';

const ROOT = join(import.meta.dirname, '../..'), LOCAL = process.argv.includes('--local'), PORT = Number(process.env.PORT ?? 4180);
const DATABASE = 'mybirobot-thu-nha', TUNNEL = 'mybirobot-duong-noi', SANDBOX = process.env.SANDBOX_IMAGE ?? 'node:22.18.0-bookworm', CLOUDFLARED = 'cloudflare/cloudflared:2026.12.2';
const say = (text: string): void => { process.stdout.write(`${text}\n`); };
const docker = (...args: string[]): string => execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const quiet = (...args: string[]): boolean => { try { docker(...args); return true; } catch { return false; } };
const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

let closing = false;
const children = new Set<ChildProcess>();
/** Bật một phần, chết thì bật lại. onLine nhận từng dòng nó in ra. */
function keep(name: string, command: string, args: string[], env: NodeJS.ProcessEnv, onLine: (line: string) => void): void {
  // Nhóm tiến trình riêng, để Ctrl+C không giết ngang mà để close tắt theo thứ tự.
  const child = spawn(command, args, { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  children.add(child);
  for (const stream of [child.stdout, child.stderr]) { let rest = ''; stream.setEncoding('utf8').on('data', (text: string) => { const lines = (rest + text).split('\n'); rest = lines.pop()!; lines.forEach(onLine); }); }
  child.once('error', () => undefined);
  child.once('close', (code) => { children.delete(child); if (closing) return; say(`${name} vừa dừng (${code}), đang bật lại.`); setTimeout(() => { if (!closing) keep(name, command, args, env, onLine); }, 1000); });
}
/** Chỉ hiện dòng báo lỗi của API và máy chấm, còn từng yêu cầu một thì không. */
const errorsOf = (name: string) => (line: string): void => { if (/"error"|Error/.test(line)) say(`${name}: ${line.slice(0, 300)}`); };

/** Có lúc Cloudflare công bố tên miền tạm chậm vài phút (github.com/cloudflare/cloudflared/issues/1835). Ai mở sớm thì máy họ còn nhớ là "không có", nên phải chờ rồi mới đưa địa chỉ.
 *  Hỏi thẳng máy chủ tên miền của Cloudflare, để chính máy này cũng không nhớ nhầm. */
async function published(host: string, wanted: () => boolean): Promise<boolean> {
  const direct = new dns.Resolver({ timeout: 3000, tries: 1 }), began = Date.now();
  let told = false;
  while (wanted()) {
    try {
      const [server] = await dns.resolveNs('trycloudflare.com');
      direct.setServers(await dns.resolve4(server!));
      if ((await direct.resolve4(host)).length) return true;
    } catch { /* chưa có, hỏi lại */ }
    if (!told && Date.now() - began > 20_000) { told = true; say(`Cloudflare đang công bố địa chỉ chậm, có khi mất vài phút. Trong lúc chờ vẫn dùng được http://localhost:${PORT}`); }
    await sleep(3000);
  }
  return false;
}

async function close(): Promise<void> {
  if (closing) return;
  closing = true;
  say('\nĐang tắt.');
  if (!LOCAL) quiet('rm', '--force', TUNNEL);
  const gone = [...children].map((child) => new Promise<void>((resolve) => { child.once('close', () => resolve()); child.kill('SIGTERM'); }));
  await Promise.race([Promise.all(gone), sleep(15_000)]);
  for (const child of children) child.kill('SIGKILL');
  quiet('stop', '--time', '10', DATABASE);
  say('Đã tắt hết. Dữ liệu thử còn giữ cho lần sau.');
}
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(signal, () => { void close().then(() => process.exit(0)); });

try {
  if (!quiet('info')) throw new Error('Cần mở Docker trước.');
  if (docker('ps', '--quiet', '--filter', `name=^${DATABASE}$`)) throw new Error('Cả bộ đang chạy ở cửa sổ khác. Tắt ở đó trước.');
  if (!quiet('image', 'inspect', SANDBOX)) { say('Tải ảnh cho hộp chạy code, chỉ lần đầu.'); docker('pull', '--quiet', SANDBOX); }

  // Chỉ mở cho chính máy này, nên người vào bằng địa chỉ tạm không với tới được.
  docker('run', '--detach', '--rm', '--name', DATABASE, '--publish', '127.0.0.1::5432', '--volume', `${DATABASE}:/var/lib/postgresql`, '--env', 'POSTGRES_HOST_AUTH_METHOD=trust', 'postgres:18-alpine');
  const url = `postgres://postgres@${docker('port', DATABASE, '5432/tcp').split('\n')[0]}/postgres`, env: NodeJS.ProcessEnv = { ...process.env, DATABASE_URL: url, SHOW_DRAFTS: '1', PORT: '0' };
  for (let tries = 0; !quiet('exec', DATABASE, 'pg_isready', '--host', '127.0.0.1', '--username', 'postgres'); tries++) { if (tries > 100) throw new Error('PostgreSQL chưa chạy được.'); await sleep(300); }
  const setup = (...args: string[]): string => execFileSync(process.execPath, [join(ROOT, 'apps/api/src/setup.ts'), ...args], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const fresh = docker('exec', DATABASE, 'psql', '-U', 'postgres', '-Atc', "select to_regclass('public.schools') is null") === 't';
  const texts = fresh ? [setup('--demo'), setup('--add-school', 'THU', 'Trường dùng thử')] : [setup(...(process.argv.includes('--new-admin') ? ['--reset-admin', 'THU'] : []))];
  const accounts = texts.flatMap((text) => text.split('\n')).filter((line) => /Mật khẩu/.test(line));
  if (!fresh) accounts.unshift('Dùng tiếp dữ liệu của lần trước, tài khoản như cũ.');

  // API bật lại thì phải về đúng cổng cũ, vì cổng web đã trỏ vào đó.
  const api = await new Promise<string>((resolve, reject) => {
    const probe = spawn(process.execPath, ['-e', "const s=require('node:net').createServer().listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})"], { stdio: ['ignore', 'pipe', 'inherit'] });
    probe.stdout.once('data', (port) => resolve(String(port).trim()));
    probe.once('error', reject);
  });
  keep('API', process.execPath, [join(ROOT, 'apps/api/src/server.ts')], { ...env, PORT: api }, errorsOf('API'));
  keep('Máy chấm', process.execPath, [join(ROOT, 'apps/grader/src/main.ts')], env, errorsOf('Máy chấm'));
  for (let tries = 0; !(await fetch(`http://127.0.0.1:${api}/api/v1/health`).then((one) => one.ok, () => false)); tries++) { if (tries > 60) throw new Error('API chưa chạy được.'); await sleep(250); }

  process.env.API_URL = `http://127.0.0.1:${api}`;
  await preview({ root: join(ROOT, 'apps/web'), build: { outDir: 'dist-may-chu' }, preview: { host: '127.0.0.1', port: PORT, strictPort: true, allowedHosts: ['.trycloudflare.com'] }, logLevel: 'warn' });
  say(`\nTrên máy này: http://localhost:${PORT}`);
  accounts.forEach(say);
  if (LOCAL) say('\nCtrl+C để tắt.');
  else {
    let shown = '';
    say('Đang xin địa chỉ tạm...');
    quiet('rm', '--force', TUNNEL);
    keep('Đường nối', 'docker', ['run', '--rm', '--name', TUNNEL, '--network', 'host', CLOUDFLARED, 'tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${PORT}`], process.env, (line) => {
      const address = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/.exec(line)?.[0];
      if (!address || address === shown) return;
      shown = address;
      void published(new URL(address).host, () => !closing && shown === address).then((ready) => { if (ready) say(`\nGửi địa chỉ này cho người thử:\n\n    ${address}\n\nAi có địa chỉ cũng vào được. Đừng nhập thông tin học sinh thật. Ctrl+C để tắt.`); });
    });
  }
} catch (error) {
  say(error instanceof Error ? error.message : String(error));
  await close();
  process.exit(1);
}
