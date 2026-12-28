import assert from 'node:assert/strict';
import { beforeEach, test, type TestContext } from 'node:test';
import type { Submission } from 'contracts';
import { ApiFailure, Unreachable } from './api.ts';
import { createWatch, pauseAfter, type Watch } from './grading.ts';

const handed: Submission = { id: 'a', lessonId: 'x', status: 'provisional', stars: 3, gained: 60, message: '', createdAt: '2026-12-29T00:00:00.000Z' };
let asked: string[], settled: Submission[], lost: string[], answer: () => Promise<Submission>, watch: Watch;
beforeEach(() => { asked = []; settled = []; lost = []; answer = async () => handed; watch = createWatch({ ask: (id) => { asked.push(id); return answer(); }, onSettled: (submission) => { settled.push(submission); }, onLost: (id) => { lost.push(id); } }); });
/** Cho đồng hồ chạy ms, trả số lần đã hỏi trong lúc đó. */
const clock = (t: TestContext) => { t.mock.timers.enable({ apis: ['setTimeout'] }); return async (ms: number): Promise<number> => { const before = asked.length; t.mock.timers.tick(ms); for (let i = 0; i < 20; i++) await Promise.resolve(); return asked.length - before; }; };

test('hỏi sau 2, 5, 10 giây, rồi thưa dần tới mỗi phút một lần', () => {
  const at: number[] = [];
  for (let waited = 0; waited < 400_000;) { waited += pauseAfter(waited); at.push(waited); }
  assert.deepEqual(at.slice(0, 5), [2000, 5000, 10_000, 20_000, 30_000]);
  assert.equal(at.at(-1)! - at.at(-2)!, 60_000);
});
test('chấm xong thì báo một lần rồi thôi hỏi; gọi hai lần cho một bài cũng chỉ hỏi một lượt', async (t) => {
  const pass = clock(t);
  watch.start(handed); watch.start(handed);
  assert.equal(await pass(1999), 0);
  assert.equal(await pass(1), 1);
  answer = async () => ({ ...handed, status: 'verified', stars: 1, gained: 20 });
  assert.equal(await pass(3000), 1);
  assert.deepEqual([settled.map(({ stars }) => stars), await pass(600_000)], [[1], 0]);
});
test('mất mạng thì hỏi lại sau, không bỏ cuộc', async (t) => {
  const pass = clock(t);
  answer = async () => { throw new Unreachable(); };
  watch.start(handed);
  await pass(2000); await pass(3000);
  answer = async () => ({ ...handed, status: 'failed' });
  await pass(5000);
  assert.deepEqual([asked.length, settled.length, lost], [3, 1, []]);
});
test('đã đăng xuất hoặc máy chủ không biết bài này thì thôi', async (t) => {
  const pass = clock(t);
  for (const code of ['UNAUTHENTICATED', 'NOT_FOUND'] as const) { answer = async () => { throw new ApiFailure(code, ''); }; watch.start({ ...handed, id: code }); await pass(2000); }
  assert.deepEqual([lost, await pass(600_000)], [['UNAUTHENTICATED', 'NOT_FOUND'], 0]);
});
test('đổi học sinh thì thôi hỏi, kể cả câu trả lời đang trên đường về', async (t) => {
  const pass = clock(t);
  let arrive: (submission: Submission) => void = () => undefined;
  answer = () => new Promise((resolve) => { arrive = resolve; });
  watch.start(handed);
  await pass(2000);
  watch.stopAll();
  arrive({ ...handed, status: 'verified' });
  assert.deepEqual([await pass(600_000), settled, lost], [0, [], []]);
});
test('bài đã chấm rồi thì không hỏi nữa', async (t) => { const pass = clock(t); watch.start({ ...handed, status: 'verified' }); assert.equal(await pass(10_000), 0); });
