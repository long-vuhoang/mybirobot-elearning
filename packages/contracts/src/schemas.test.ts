import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isNetworkFor, NETWORK_CHOICES } from './network.ts';
import { meSchema, reviewSchema, stepSchema, submissionPayloadSchema } from './index.ts';

const step = { id: 's1', title: 'Đoán xem', widget: { type: 'none' }, options: ['A', 'B'], answer: { choice: 0 }, feedback: { correct: 'Đúng', wrong: 'Sai' } };

test('bước hợp lệ được nhận', () => assert.equal(stepSchema.safeParse(step).success, true));
test('trường gõ sai tên bị từ chối', () => assert.equal(stepSchema.safeParse({ ...step, optoins: [] }).success, false));
test('loại hình lạ bị từ chối', () => assert.equal(stepSchema.safeParse({ ...step, widget: { type: 'video' } }).success, false));
test('trọng số phần thưởng ngoài khoảng bị từ chối', () => {
  const send = (up: number) => submissionPayloadSchema.safeParse({ kind: 'lab2d', mode: 'sliders', weights: { up, spin: 0, force: 0 } }).success;
  assert.deepEqual([send(1), send(5), send(NaN)], [true, false, false]);
});
test('mạng nơ-ron chỉ nhận các mức trong danh sách, đúng môi trường', () => {
  const send = (network: object) => submissionPayloadSchema.safeParse({ kind: 'lab2d', mode: 'code', code: '', network }).success, good = { hidden: 48, learningRate: 0.005, games: 150 };
  assert.deepEqual([send(good), send({ ...good, hidden: 4096 }), send({ ...good, games: 1e6 }), send({ hidden: 48 })], [true, false, false, false]);
  assert.deepEqual([isNetworkFor('pendulum', good), isNetworkFor('cartpole', good), isNetworkFor('pendulum', undefined)], [true, false, false]);
  for (const { hidden, learningRate, games } of Object.values(NETWORK_CHOICES)) for (const one of hidden) assert.equal(send({ hidden: one, learningRate: learningRate[0], games: games[0] }), true);
});
test('tài khoản không nhận trường ngoài hợp đồng, ví dụ email', () => {
  const me = { id: '1', displayName: 'A', username: 'a.8a', role: 'student', school: { code: 'X', name: 'X' }, class: null, settings: { theme: 'dark', textSize: 'normal', motion: 'full', sound: 'on' }, mustChangePassword: false, seen: ['welcome'] };
  assert.equal(meSchema.safeParse(me).success, true);
  assert.equal(meSchema.safeParse({ ...me, email: 'a@b.c' }).success, false);
});
test('câu ôn gửi xuống trình duyệt không được kèm đáp án, lời giải thích hay bài gốc', () => {
  const { answer, feedback, ...question } = step, review = (one: object) => reviewSchema.safeParse({ id: 'r', chapterId: 'c', questions: [one], answered: [] }).success;
  assert.equal(review(question), true);
  for (const extra of [{ answer }, { feedback }, { lessonId: 'x' }]) assert.equal(review({ ...question, ...extra }), false);
});
