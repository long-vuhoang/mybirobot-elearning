import assert from 'node:assert/strict';
import { test } from 'node:test';
import { meSchema, stepSchema, submissionPayloadSchema } from './index.ts';

const step = { id: 's1', title: 'Đoán xem', widget: { type: 'none' }, options: ['A', 'B'], answer: { choice: 0 }, feedback: { correct: 'Đúng', wrong: 'Sai' } };

test('bước hợp lệ được nhận', () => assert.equal(stepSchema.safeParse(step).success, true));
test('trường gõ sai tên bị từ chối', () => assert.equal(stepSchema.safeParse({ ...step, optoins: [] }).success, false));
test('loại hình lạ bị từ chối', () => assert.equal(stepSchema.safeParse({ ...step, widget: { type: 'video' } }).success, false));
test('trọng số phần thưởng ngoài khoảng bị từ chối', () => {
  const send = (up: number) => submissionPayloadSchema.safeParse({ kind: 'lab2d', mode: 'sliders', weights: { up, spin: 0, force: 0 } }).success;
  assert.deepEqual([send(1), send(5), send(NaN)], [true, false, false]);
});
test('tài khoản không nhận trường ngoài hợp đồng, ví dụ email', () => {
  const me = { id: '1', displayName: 'A', username: 'a.8a', role: 'student', school: { code: 'X', name: 'X' }, class: null, settings: { theme: 'dark', textSize: 'normal', motion: 'full', sound: 'on' } };
  assert.equal(meSchema.safeParse(me).success, true);
  assert.equal(meSchema.safeParse({ ...me, email: 'a@b.c' }).success, false);
});
