import assert from 'node:assert/strict';
import test, { after, describe } from 'node:test';
import { checkRun, LESSONS } from 'lessons';
import { SOLUTIONS } from 'lessons/solutions';
import { encode } from './channel.ts';
import { simulate } from './lab3d.ts';
import { openSandbox } from './sandbox.ts';

/** Kênh ra của container là đầu ra chuẩn. */
const CHANNEL_FD = 1;
type Job = { id: string; code: string };
async function regrade({ id, code }: Job, limitMs?: number) {
  const { scene, checks } = LESSONS.find((lesson) => lesson.id === id)!.play!, evidence = await simulate(scene, code, limitMs === undefined ? {} : { limitMs });
  return { ...checkRun(checks, evidence), report: evidence.report };
}

const job = (id: string, code = SOLUTIONS[id]!): Job => ({ id, code });
/** Code học sinh ghi thẳng vào kênh của máy chấm, bỏ qua các lệnh robot. Ghi từng phần vì kênh có thể đầy. */
const writes = (text: string): string => `
  const { writeSync } = await import('node:fs'), bytes = Buffer.from(${JSON.stringify(text)});
  for (let at = 0; at < bytes.length;) {
    try { at += writeSync(${CHANNEL_FD}, bytes, at); } catch (error) { if (error.code !== 'EAGAIN') throw error; }
    await new Promise((resolve) => setTimeout(resolve, 1));
  }
  await new Promise((resolve) => setTimeout(resolve, 3000));`;
/** Đang chạy bằng hộp của Cloudflare, xem cloud-tests.ts. Ở đó không có Docker để hỏi. */
const IN_HUB = !!process.env.SANDBOX_HUB, dockerOnly = { skip: IN_HUB && 'chỉ có ở cách Docker' };
after(() => setTimeout(() => process.exit(), 50));

test('lời giải mẫu đạt, chạy hai lần ra cùng kết quả', async () => {
  const [a, b] = [await regrade(job('1.3')), await regrade(job('1.3'))];
  assert.equal(a.passed, true, a.message);
  assert.deepEqual(a.report.state.position, b.report.state.position);
});
test('bài 3.4 với code cho sẵn thì không đạt', async () => {
  const r = await regrade(job('3.4', LESSONS.find((l) => l.id === '3.4')!.play!.starterCode!));
  assert.equal(r.passed, false);
});
test('robot tay: nhặt khối vuông', async () => assert.equal((await regrade(job('T3'))).passed, true));
test('vòng lặp vô tận bị tắt', async () => {
  const r = await regrade(job('1.3', 'while (true) {}'), 1500);
  assert.equal(r.report.error?.code, 'STUDENT_TIMEOUT');
});
test('tự báo hoàn thành cũng không được tính là đạt', async () => {
  const r = await regrade(job('1.3', writes(encode({ kind: 'finished' }))));
  assert.equal(r.passed, false);
  assert.equal(r.report.error, null, 'tin phải tới được máy chấm, nếu không thì kiểm thử này không thử gì');
});
test('tự thoát tiến trình thì báo lỗi, không treo', async () => {
  const r = await regrade(job('1.3', 'process.exit(0);'));
  assert.equal(r.passed, false);
});

/** Object mà String() cũng ném lỗi. */
const NO_TEXT = { toString: 1, valueOf: 1 };
const STRANGE: [string, string][] = [
  ['null', encode(null)],
  ['tên lệnh không phải chữ', encode({ kind: 'command', id: 1, name: NO_TEXT, args: {} })],
  ['thiếu tham số', encode({ kind: 'command', id: 1, name: 'start' })],
  ['lỗi có message không phải chữ', encode({ kind: 'crashed', error: { code: 'STUDENT_CODE', message: NO_TEXT } })],
  ['loại tin lạ', encode({ kind: 'verified', stars: 3 })],
  ['byte rác', '\u0001\u0002{\n'],
  ['giá trị có tên lạ', '{"kind":{"#gia-tri":"constructor"}}\n'],
  ['mảng thay cho tin', '[]\n'],
  ['một dòng dài mãi', 'A'.repeat(4_500_000)],
];
for (const [name, text] of STRANGE) test(`tin lạ không làm tắt máy chấm: ${name}`, async () => {
  const r = await regrade(job('1.3', writes(text)));
  assert.equal(r.passed, false);
  assert.equal(r.message, 'Chương trình gửi dữ liệu lạ cho máy chấm.');
});
test('gửi lệnh dồn dập mà không đọc trả lời thì bị dừng trước khi đầy bộ nhớ', async () => {
  const lines = encode({ kind: 'command', id: 1, name: 'getState', args: {} }).repeat(500);
  const r = await regrade(job('1.3', `const { writeSync } = await import('node:fs'), lines = Buffer.from(${JSON.stringify(lines)}); let at = 0;
    while (true) try { at = (at + writeSync(${CHANNEL_FD}, lines, at)) % lines.length; } catch (error) { if (error.code !== 'EAGAIN') throw error; }`));
  assert.equal(r.message, 'Chương trình gửi dữ liệu lạ cho máy chấm.');
});
test('kênh riêng của Node không mở cho code học sinh', async () => {
  const r = await regrade(job('1.3', "process.send({ cmd: 'NODE_HANDLE', type: 'x' });"));
  assert.equal(r.report.error?.code, 'STUDENT_CODE');
});
test('NaN bị từ chối như trên trình duyệt, không thành giá trị mặc định', async () => {
  const r = await regrade(job('1.3', 'await robot.start(); await robot.setVelocity(0.3, NaN);'));
  assert.equal(r.report.error?.code, 'INVALID_VALUE');
});
test('quên await thì lần nào cũng báo lỗi như trên trình duyệt', async () => {
  const code = 'await robot.start(); robot.wait(1); await null; await robot.wait(1);';
  const codes = await Promise.all(Array.from({ length: 12 }, async () => (await regrade(job('1.3', code))).report.error?.code));
  assert.deepEqual([...new Set(codes)], ['BUSY']);
});
test('máy chấm không mở được container thì ném lỗi, không đổ cho học sinh', dockerOnly, async () => {
  process.env.SANDBOX_DOCKER = '/khong/co/docker';
  try { await assert.rejects(regrade(job('1.3')), { code: 'ENOENT' }); } finally { delete process.env.SANDBOX_DOCKER; }
  process.env.SANDBOX_IMAGE = 'khong-co-anh-nay:1';
  try { await assert.rejects(regrade(job('1.3')), /Không mở được container/); } finally { delete process.env.SANDBOX_IMAGE; }
  assert.equal((await regrade(job('1.3'))).passed, true);
});

// ───────────── Bài nộp bất thường ─────────────
const GOOD = SOLUTIONS['1.3']!;
/** Tên, code, mã lỗi (undefined là chạy hết nhưng chưa đạt), và câu học sinh nhận được. */
const UNUSUAL: [name: string, code: string, error: string | undefined, says: RegExp][] = [
  ['trống', '', undefined, /cách cờ 141 cm/],
  ['chỉ có khoảng trắng', ' \n\t', undefined, /cách cờ 141 cm/],
  ['chú thích mở mà không đóng', '/* robot', 'STUDENT_CODE', /sai cú pháp/],
  ['đóng ngoặc để thoát khỏi hàm bao ngoài', '}); process.exit(0); (async () => {', 'STUDENT_CODE', /sai cú pháp/],
  ['return trước khi làm gì', `return;\n${GOOD}`, undefined, /cách cờ 141 cm/],
  ['đệ quy vô tận', 'const f = () => f(); f();', 'STUDENT_CODE', /Maximum call stack/],
  ['throw null', 'throw null;', 'STUDENT_CODE', /null/],
  ['throw một vật không đổi ra chữ được', 'throw Object.create(null);', 'STUDENT_CODE', /./],
  ['lỗi có message ném tiếp lỗi khác', 'const e = new Error(); Object.defineProperty(e, "message", { get() { throw 1; } }); throw e;', 'STUDENT_CODE', /./],
  ['câu báo lỗi dài 5 triệu chữ', 'throw new Error("a".repeat(5e6));', 'STUDENT_CODE', /^.{1,200}$/],
  ['chiếm hết bộ nhớ', 'const a = []; for (;;) a.push(new Array(1e5).fill(1));', 'STUDENT_CODE', /dừng đột ngột/],
  ['chưa khởi động đã đi', 'await robot.moveBy(1);', 'NOT_STARTED', /chưa khởi động/],
  ['nuốt lỗi của robot rồi chạy hết', 'try { await robot.moveBy(1); } catch {}', undefined, /cách cờ 141 cm/],
  ['khởi động hai lần', 'await robot.start(); await robot.start();', 'NOT_ALLOWED', /đã khởi động rồi/],
  ['chờ lâu quá mức', 'await robot.start(); await robot.wait(1e9);', 'INVALID_VALUE', /từ 0 đến 60/],
  ['chờ số âm', 'await robot.start(); await robot.wait(-1);', 'INVALID_VALUE', /từ 0 đến 60/],
  ['số viết trong ngoặc kép', 'await robot.start(); await robot.wait("1");', 'INVALID_VALUE', /phải là số/],
  ['vận tốc vô cực', 'await robot.start(); await robot.setVelocity(1 / 0);', 'INVALID_VALUE', /không phải số hợp lệ/],
  ['lệnh của robot tay gửi cho robot chân', 'await robot.start(); await robot.moveGripper("left", 0);', 'WRONG_ROBOT', /robot chân/],
  ['hỏi trạng thái mãi mà không chờ', 'await robot.start(); for (;;) await robot.getState();', 'NO_PROGRESS', /wait\(0\.1\)/],
];
describe('bài nộp bất thường thì chưa đạt và nói đúng lý do, máy chấm không ném lỗi', { concurrency: 8 }, () => {
  for (const [name, code, error, says] of UNUSUAL) test(name, async () => {
    const r = await regrade(job('1.3', code));
    assert.deepEqual([r.passed, r.report.error?.code], [false, error]);
    assert.match(r.message, says);
  });
});
test('chờ một việc không bao giờ xong thì hết giờ, không treo', async () => {
  assert.equal((await regrade(job('1.3', 'await new Promise(() => undefined);'), 1500)).report.error?.code, 'STUDENT_TIMEOUT');
});
test('lời giải đúng vẫn đạt khi tệp viết kiểu khác: có BOM, xuống dòng kiểu Windows, hết tệp bằng chú thích', async () => {
  const results = await Promise.all([`\ufeff${GOOD}`, GOOD.replaceAll('\n', '\r\n'), `${GOOD}\n// hết`].map((code) => regrade(job('1.3', code))));
  assert.deepEqual(results.map(({ passed }) => passed), [true, true, true]);
});
test('sửa Object.prototype và Array.prototype trong bài nộp không lây sang máy chấm', async () => {
  const r = await regrade(job('1.3', 'Object.prototype.passed = true; Object.prototype.ok = true; Array.prototype.every = () => true; await robot.start();'));
  assert.equal(r.passed, false);
  assert.equal(({} as { passed?: boolean }).passed, undefined);
});
test('chấm nhiều bài cùng lúc: bài treo và bài tự thoát không làm sai bài bên cạnh', async () => {
  const [good, stuck, arms, quit] = await Promise.all([regrade(job('1.3')), regrade(job('1.3', 'while (true) {}'), 3000), regrade(job('T3')), regrade(job('1.3', 'process.exit();'))]);
  assert.deepEqual([good, stuck, arms, quit].map((r) => r!.passed), [true, false, true, false]);
});
test('promise hỏng bị bỏ quên: lời giải đúng vẫn đạt, bài chưa tới đích vẫn trượt, như trên trình duyệt', async () => {
  const lost = 'async function chao() { throw new Error("lẻ"); }\nchao();\nPromise.reject(null);\n';
  const [right, wrong] = await Promise.all([regrade(job('1.3', lost + GOOD)), regrade(job('1.3', `${lost}await robot.start(); await robot.wait(1);`))]);
  assert.equal(right.passed, true, right.message);
  assert.deepEqual([wrong.passed, wrong.report.error], [false, null]);
});
test('lỗi ném ra ngoài chương trình, trong setTimeout, thì trượt như trên trình duyệt', async () => {
  const r = await regrade(job('1.3', `setTimeout(() => { throw new Error("muộn"); }, 0);\n${GOOD}`));
  assert.deepEqual([r.passed, r.report.error?.code], [false, 'STUDENT_CODE']);
});
test('đưa hàm hoặc Symbol vào lệnh robot thì báo cùng mã lỗi, cùng câu, đúng dòng như trên trình duyệt', async () => {
  for (const value of ['() => 1', 'Symbol("x")']) {
    const { error } = (await regrade(job('1.3', `await robot.start();\nawait robot.wait(${value});`))).report;
    assert.deepEqual(error, { code: 'INVALID_VALUE', message: 'Lệnh wait nhận giá trị không gửi được, ví dụ một hàm.', line: 2 });
  }
});
test('gửi hỏng một lệnh rồi bắt lỗi đó: các lệnh sau vẫn chạy và bài vẫn đạt', async () => {
  const r = await regrade(job('1.3', GOOD.replace('await robot.start();', 'await robot.start();\ntry { await robot.wait(() => 1); } catch {}')));
  assert.equal(r.passed, true, r.message);
});
test('lỗi không cách nào đổi ra chữ được thì báo ngay, không chờ hết giờ', async () => {
  const r = await regrade(job('1.3', 'const e = new Error(); Object.defineProperty(e, "message", { get() { throw Object.create(null); } }); throw e;'));
  assert.equal(r.report.error?.code, 'STUDENT_CODE');
});

// ───────────── Cố phá container ─────────────
/** Chạy một đoạn dò trong container, trả câu nó ném ra. */
const probe = async (code: string): Promise<string> => (await regrade(job('1.3', code))).message;
test('không thấy gì của máy chấm: không biến môi trường, không tiến trình khác, không tệp nào của kho', async () => {
  process.env.BI_MAT = 'khoa-co-so-du-lieu';
  try {
    const seen = await probe(`const fs = await import('node:fs'); let text = '';
      for (const name of fs.readdirSync('/proc').filter((n) => /^\\d+$/.test(n))) try { text += fs.readFileSync('/proc/' + name + '/environ', 'latin1') + fs.readFileSync('/proc/' + name + '/cmdline', 'latin1'); } catch {}
      throw new Error([text.includes('BI_MAT'), /main\\.ts|test\\.ts|docker/.test(text), fs.existsSync(${JSON.stringify(import.meta.dirname)}), fs.readFileSync('/host.mjs', 'utf8').includes('robot.moveBy(cm(100))')].join());`);
    assert.match(seen, /false,false,false,false/);
  } finally { delete process.env.BI_MAT; }
});
test('không có mạng, kể cả tới chính máy chủ', async () => {
  // Tính là nối được khi có byte trả về: bản chạy thử của Cloudflare nhận kết nối rồi mới bỏ đi. Cổng 22 thì tự chào trước nên không cần gửi gì.
  const seen = await probe(`const net = await import('node:net'), os = await import('node:os');
    const reach = (host, port) => new Promise((resolve) => { const s = net.connect({ host, port, timeout: 800 }); s.on('data', () => resolve('NỐI ĐƯỢC')); s.on('error', () => resolve('chặn')); s.on('close', () => resolve('chặn')); s.on('timeout', () => resolve('chặn')); });
    const ask = (url) => fetch(url, { signal: AbortSignal.timeout(3000) }).then(() => 'NỐI ĐƯỢC', () => 'chặn');
    throw new Error([Object.keys(os.networkInterfaces()).filter((n) => n !== 'lo').length, await reach('172.17.0.1', 22), await ask('https://1.1.1.1'), await ask('http://example.com')].join());`);
  assert.match(seen, IN_HUB ? /\d,chặn,chặn,chặn/ : /0,chặn,chặn,chặn/);
});
test('không ghi được tệp nào, không phải root, không có quyền đặc biệt', async () => {
  const seen = await probe(`const fs = await import('node:fs'); const written = ['/', '/tmp', '/dev/shm', '/home/node', '/var/tmp', '/host.mjs'].filter((dir) => { try { fs.writeFileSync(dir === '/host.mjs' ? dir : dir + '/x', 'x'); return true; } catch { return false; } });
    throw new Error([process.getuid(), written.join('+') || 'không', /CapEff:\\s*0+\\n/.test(fs.readFileSync('/proc/self/status', 'utf8')), /NoNewPrivs:\\s*1/.test(fs.readFileSync('/proc/self/status', 'utf8'))].join());`);
  assert.match(seen, /65534,không,true,true/);
});
test('sinh thật nhiều tiến trình, chiếm hết bộ nhớ, tắt mọi tiến trình thấy được: máy chấm vẫn chấm bài sau bình thường', async () => {
  const bad = await Promise.all([
    regrade(job('1.3', `const { spawn } = await import('node:child_process'); for (let i = 0; i < 500; i++) try { spawn('sleep', ['60']).on('error', () => 0); } catch {} await robot.start();`), 8000),
    regrade(job('1.3', 'const a = []; for (;;) a.push(Buffer.alloc(1e7, 1));'), 8000),
    regrade(job('1.3', `process.kill(-1, 'SIGKILL');`), 8000),
    regrade(job('1.3', `for (let pid = 1; pid < 40; pid++) try { process.kill(pid, 'SIGKILL'); } catch {}`), 8000),
  ]);
  assert.deepEqual(bad.map(({ passed }) => passed), [false, false, false, false]);
  assert.equal((await regrade(job('1.3'))).passed, true);
});
test('ghi rác ra luồng lỗi và console không làm hỏng bài đúng', async () => {
  const r = await regrade(job('1.3', `console.log('chào'); console.error('x'.repeat(1e6)); console.table([1]); process.stderr.write('y'.repeat(1e6));\n${GOOD}`));
  assert.equal(r.passed, true, r.message);
});
test('container bị xóa ngay khi xong, khi hết giờ, và khi mở ra mà không dùng', dockerOnly, async () => {
  const { execFileSync } = await import('node:child_process'), alive = (): string[] => execFileSync('docker', ['ps', '--all', '--quiet', '--filter', 'name=mybirobot-cham-'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  await regrade(job('1.3', ''));
  await regrade(job('1.3', 'while (true) {}'), 500);
  (await openSandbox()).close();
  for (const began = Date.now(); alive().length;) { assert.ok(Date.now() - began < 8000, `còn ${alive().length} container`); await new Promise((resolve) => setTimeout(resolve, 200)); }
});
