/** Từng bài trong nội dung, huấn luyện thật, phải cho đúng số sao ở docs/07. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Lab2dLesson, NetworkSettings } from 'contracts';
import { CARTPOLE_SETTINGS } from 'lab2d';
import { type Graded, grade, type Lab2dPayload, type SeedResult, training } from './index.ts';

const lessonOf = (id: string): Lab2dLesson => JSON.parse(readFileSync(new URL(`../../../../content/labs/${id}.json`, import.meta.url), 'utf8')) as Lab2dLesson;
/** Bài nộp khi học sinh giữ nguyên code cho sẵn. */
const startCode = ({ start }: Lab2dLesson): Extract<Lab2dPayload, { mode: 'code' }> => ({ kind: 'lab2d', mode: 'code', code: start.code!, ...(start.network && { network: start.network }) });
function learn(lesson: Lab2dLesson, payload: Lab2dPayload = startCode(lesson)): Graded {
  return grade(lesson, lesson.seeds.map((seed): SeedResult => { const run = training(lesson.env, payload, seed); for (;;) { const step = run.next(); if (step.done) return step.value; } }));
}

test('lớp 5: chỉ một thẻ được sao, và được cả ba', () => {
  const lesson = lessonOf('lop5.c5.b3');
  assert.deepEqual(['spin', 'still', 'up'].map((card) => learn(lesson, { kind: 'lab2d', mode: 'cards', card }).stars), [0, 0, 3]);
});
test('THCS: mở bài chưa có sao, thưởng hướng lên được hai, cân ba trọng số được ba', () => {
  const lesson = lessonOf('thcs.c5.b2'), stars = ([[0.2, 0.6, 0], [1, 0, 0], [1, 0.2, 0.1]] as const).map(([up, spin, force]) => learn(lesson, { kind: 'lab2d', mode: 'sliders', weights: { up, spin, force } }).stars);
  assert.deepEqual(stars, [0, 2, 3]);
});
test('THPT: phần thưởng gốc của Gymnasium được hai sao, còn chỗ để cải thiện', () => assert.equal(learn(lessonOf('thpt.c3.b3')).stars, 2));
test('THPT: hàm mẫu được ba sao', () => assert.equal(learn(lessonOf('thpt.c4.b3')).stars, 3));
test('THPT, xe đẩy: mở bài chưa có sao, cấu hình tốt được ba', () => {
  const lesson = lessonOf('thpt.c4.b4');
  assert.equal(learn(lesson).stars, 0);
  assert.equal(learn(lesson, { ...startCode(lesson), network: CARTPOLE_SETTINGS as NetworkSettings }).stars, 3);
});
