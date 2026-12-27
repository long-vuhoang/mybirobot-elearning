import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { LESSONS } from 'lessons';
import { SOLUTIONS } from 'lessons/solutions';
import { regrade } from './regrade.ts';

const job = (id: string, code = SOLUTIONS[id]!) => { const p = LESSONS.find((l) => l.id === id)!.play!; return { scene: p.scene, checks: p.checks, code, seed: 0 }; };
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
  const r = await regrade(job('1.3', "process.send({ kind: 'finished' });"));
  assert.equal(r.passed, false);
});
test('tự thoát tiến trình thì báo lỗi, không treo', async () => {
  const r = await regrade(job('1.3', 'process.exit(0);'));
  assert.equal(r.passed, false);
});
