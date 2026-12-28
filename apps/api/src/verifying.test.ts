import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openContent } from './content.ts';
import { gradeVerify, isPossible, thresholdOf, type VerifyPayload } from './verifying.ts';

const source = openContent({ drafts: true }).verify('thpt.c5.b2')!, { lesson, report } = source;
const RIGHT = { friction: 0.1, delayMs: 30, kpScale: 0.6, extraMass: 8 };
const payload = (more: Partial<VerifyPayload> = {}): VerifyPayload => ({ kind: 'verify', weakest: lesson.weakest.choice, thresholds: RIGHT, note: '', ...more });
const wrongChoice = (lesson.weakest.choice + 1) % lesson.weakest.options.length;

test('ngưỡng của walk-default đúng như bảng chủ dự án đã duyệt: ngã quá nửa số lần, không phải ngã lần đầu', () => {
  assert.deepEqual(Object.fromEntries(report.axes.map((axis) => [axis.fault, thresholdOf(report, axis)])), RIGHT);
});
test('ngã đúng một nửa thì chưa phải ngưỡng; mức nào cũng đi được thì không có ngưỡng', () => {
  const axis = (...survived: number[]) => ({ fault: 'x', label: '', unit: '', cells: survived.map((one, level) => ({ level, survived: one, replay: null })) });
  assert.deepEqual([axis(10, 5, 4, 0), axis(10, 9, 5), axis(0)].map((one) => thresholdOf(report, one)), [2, null, 0]);
});
test('sao cộng dồn: điểm yếu, rồi bốn ngưỡng, rồi phần viết do thầy cô chấm', () => {
  const graded = (more: Partial<VerifyPayload>, teacher?: boolean) => { const { stars, status, result } = gradeVerify(source, payload(more), teacher); return [stars, status, result.weakest, result.thresholds, result.note]; };
  const { extraMass: _, ...three } = RIGHT, note = 'Chậm 30 ms là ngã cả 10 lần.';
  assert.deepEqual(graded({ weakest: wrongChoice, thresholds: {} }), [0, 'verified', false, 0, 'none']);
  assert.deepEqual(graded({ weakest: wrongChoice, note }), [0, 'verified', false, 4, 'held'], 'thiếu sao đầu thì các sao sau không tính');
  assert.deepEqual(graded({ thresholds: {} }), [1, 'verified', true, 0, 'none']);
  assert.deepEqual(graded({ thresholds: three, note }), [1, 'verified', true, 3, 'held']);
  assert.deepEqual(graded({ thresholds: { ...RIGHT, delayMs: 20 } }), [1, 'verified', true, 3, 'none']);
  assert.deepEqual(graded({}), [2, 'verified', true, 4, 'none']);
  assert.deepEqual(graded({ note: ' \n' }), [2, 'verified', true, 4, 'none'], 'toàn khoảng trắng là chưa viết');
  assert.deepEqual(graded({ note }), [2, 'needs_teacher', true, 4, 'waiting']);
  assert.deepEqual(graded({ note }, true), [3, 'verified', true, 4, 'accepted']);
  assert.deepEqual(graded({ note }, false), [2, 'verified', true, 4, 'declined']);
});
test('trả lời sai thì lời nhắn không nói ra đáp án', () => {
  const { message } = gradeVerify(source, payload({ weakest: wrongChoice }));
  assert.equal(message, lesson.weakest.wrong);
  assert.equal(message.includes(lesson.weakest.options[lesson.weakest.choice]!), false);
});
test('điều kiện không bao giờ ngã: phải nói rõ là không ngã, bỏ trống thì chưa đúng', () => {
  const sturdy = { lesson, report: { ...report, axes: report.axes.map((axis) => (axis.fault === 'friction' ? { ...axis, cells: axis.cells.slice(0, 3) } : axis)) } }, { friction: _, ...rest } = RIGHT;
  assert.equal(gradeVerify(sturdy, payload({ thresholds: { ...rest, friction: null } })).stars, 2);
  assert.equal(gradeVerify(sturdy, payload({ thresholds: rest })).stars, 1);
});
test('câu trả lời không thể có trên màn thì không nhận', () => {
  assert.equal(isPossible(source, payload({ thresholds: {} })), true);
  for (const more of [{ weakest: 3 }, { thresholds: { delayMs: 25 } }, { thresholds: { la: 1 } }, { thresholds: { constructor: 1 } }] as Partial<VerifyPayload>[]) assert.equal(isPossible(source, payload(more)), false, JSON.stringify(more));
});
