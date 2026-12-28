import assert from 'node:assert/strict';
import test, { after, describe } from 'node:test';
import { LESSONS } from 'lessons';
import { SOLUTIONS } from 'lessons/solutions';
import { CHANNEL_FD, encode } from './channel.ts';
import { regrade } from './regrade.ts';

const job = (id: string, code = SOLUTIONS[id]!) => { const p = LESSONS.find((l) => l.id === id)!.play!; return { scene: p.scene, checks: p.checks, code, seed: 0 }; };
/** Code học sinh ghi thẳng vào kênh của máy chấm, bỏ qua các lệnh robot. Ghi từng phần vì kênh có thể đầy. */
const writes = (text: string): string => `
  const { writeSync } = await import('node:fs'), bytes = Buffer.from(${JSON.stringify(text)});
  for (let at = 0; at < bytes.length;) {
    try { at += writeSync(${CHANNEL_FD}, bytes, at); } catch (error) { if (error.code !== 'EAGAIN') throw error; }
    await new Promise((resolve) => setTimeout(resolve, 1));
  }
  await new Promise((resolve) => setTimeout(resolve, 3000));`;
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
  ['byte rác', 'AQIDBA==\n'],
  ['một dòng dài mãi', 'A'.repeat(1_500_000)],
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
test('máy chấm không mở được tiến trình con thì ném lỗi, không đổ cho học sinh', async () => {
  const node = process.execPath;
  process.execPath = '/khong/co/node';
  try { await assert.rejects(regrade(job('1.3')), { code: 'ENOENT' }); } finally { process.execPath = node; }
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
test('tiến trình chạy code học sinh không được truyền biến môi trường nào', async () => {
  assert.match((await regrade(job('1.3', 'throw new Error("có " + Object.keys(process.env).length + " biến");'))).message, /có 0 biến/);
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

/** Lỗi đã biết mà chưa sửa. todo: vẫn chạy và hiện trong báo cáo, nhưng chưa làm hỏng CI. Sửa xong thì bỏ todo. */
// Chỉ thử xem có quyền hay không: tín hiệu 0 không tắt ai, và chỉ đếm số byte chứ không in nội dung ra.
for (const [name, code] of [
  ['đọc biến môi trường của máy chấm', 'const { readFileSync } = await import("node:fs"); let size = 0; try { size = readFileSync("/proc/" + process.ppid + "/environ").length; } catch {} if (size) throw new Error("LỌT");'],
  ['gửi tín hiệu tới máy chấm', 'let reached = false; try { reached = process.kill(process.ppid, 0); } catch {} if (reached) throw new Error("LỌT");'],
] as const) test(`code học sinh không ${name} được`, { todo: 'Phải tách tiến trình chạy code vào container, ticket M4' }, async () => {
  assert.doesNotMatch((await regrade(job('1.3', code))).message, /LỌT/);
});
