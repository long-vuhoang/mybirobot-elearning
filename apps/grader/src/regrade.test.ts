import assert from 'node:assert/strict';
import test, { after } from 'node:test';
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
