import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import type { Step, TheoryLesson } from 'contracts';
import { canAdvance, canCheck, feedbackOf, openStep, reduce, type PlayerAction, type PlayerState } from './machine.ts';

const LESSONS = join(import.meta.dirname, '../../../../content/lessons');
const lesson = (id: string): Step[] => (JSON.parse(readFileSync(join(LESSONS, `${id}.json`), 'utf8')) as TheoryLesson).steps;
const thcs = lesson('thcs.c2.b2');
const play = (steps: Step[], from: number, ...actions: PlayerAction[]): PlayerState => actions.reduce((state, action) => reduce(steps, state, action), openStep(steps, from));
const pick = (choice: number): PlayerAction => ({ type: 'pick', choice });
const drag = (value: number): PlayerAction => ({ type: 'drag', value });
const [check, hint, retry, next] = (['check', 'hint', 'retry', 'next'] as const).map((type): PlayerAction => ({ type })) as [PlayerAction, PlayerAction, PlayerAction, PlayerAction];

test('bảng: Đúng', () => {
  assert.deepEqual(feedbackOf(thcs, play(thcs, 1, pick(1), check)), { tone: 'ok', title: 'correct', text: thcs[1]!.feedback.correct, button: 'next' });
});
test('bảng: Đúng ở bước cuối thì nút là Hoàn thành bài', () => assert.equal(feedbackOf(thcs, play(thcs, 4, pick(0), check))?.button, 'finish'));
test('bảng: Sai ở câu đoán vẫn đi tiếp được', () => {
  const state = play(thcs, 0, pick(0), check);
  assert.deepEqual(feedbackOf(thcs, state), { tone: 'retry', title: 'guessWrong', text: thcs[0]!.feedback.wrong, button: 'next' });
  assert.equal(reduce(thcs, state, next).index, 1);
});
test('bảng: Sai thì phải thử lại, không đi tiếp được', () => {
  const state = play(thcs, 1, pick(0), check);
  assert.deepEqual(feedbackOf(thcs, state), { tone: 'retry', title: 'wrong', text: thcs[1]!.feedback.wrong, button: 'retry' });
  assert.equal(reduce(thcs, state, next), state);
});
test('bảng: Sai ở bài kéo dùng câu tooHigh hoặc tooLow', () => {
  assert.equal(feedbackOf(thcs, play(thcs, 2, drag(35), check))?.text, thcs[2]!.feedback.tooHigh);
  assert.equal(feedbackOf(thcs, play(thcs, 2, drag(15), check))?.text, thcs[2]!.feedback.tooLow);
});
test('bảng: Gợi ý, trước hay sau khi chọn đều xem được', () => {
  for (const state of [play(thcs, 1, hint), play(thcs, 1, pick(0), hint)]) {
    assert.deepEqual(feedbackOf(thcs, state), { tone: 'hint', title: 'hint', text: thcs[1]!.feedback.wrong, button: 'retry' });
    assert.equal(state.usedHint, true);
  }
  assert.equal(feedbackOf(thcs, play(thcs, 2, hint))?.text, thcs[2]!.feedback.tooLow);
});

test('Kiểm tra khóa tới khi chọn, hoặc tới khi kéo ít nhất một lần', () => {
  assert.deepEqual([play(thcs, 1), play(thcs, 1, drag(20)), play(thcs, 1, pick(0))].map((s) => canCheck(thcs[1]!, s)), [false, false, true]);
  assert.deepEqual([play(thcs, 2), play(thcs, 2, drag(20))].map((s) => canCheck(thcs[2]!, s)), [false, true]);
  assert.equal(play(thcs, 1, check).status, 'idle');
});
test('Thử lại bỏ lựa chọn nhưng giữ vị trí thanh kéo, và nhớ đã xem gợi ý', () => {
  const afterWrong = play(thcs, 1, drag(20), pick(0), check, retry);
  assert.deepEqual([afterWrong.choice, afterWrong.value, afterWrong.status], [null, 20, 'idle']);
  const afterHint = play(thcs, 2, drag(35), hint, retry);
  assert.deepEqual([afterHint.value, afterHint.usedHint, canCheck(thcs[2]!, afterHint)], [35, true, false]);
});
test('đổi lựa chọn khi đang Sai thì dải phản hồi mất ngay', () => {
  assert.equal(feedbackOf(thcs, play(thcs, 1, pick(0), check, pick(2))), null);
  assert.equal(feedbackOf(thcs, play(thcs, 2, drag(35), check, drag(30))), null);
});
test('đã Đúng thì không đổi được nữa, nhưng hình để thử vẫn kéo được', () => {
  assert.equal(play(thcs, 1, pick(1), check, pick(0)).choice, 1);
  assert.equal(play(thcs, 2, drag(25), check, drag(10)).value, 25);
  const state = play(thcs, 1, pick(1), check, drag(40));
  assert.deepEqual([state.value, state.status], [40, 'correct']);
});
test('sang bước mới thì xóa lựa chọn, gợi ý và đặt lại hình', () => {
  const state = play(thcs, 0, hint, retry, pick(1), check, next);
  assert.deepEqual(state, { index: 1, status: 'idle', choice: null, value: 10, moved: false, usedHint: false });
});
test('bỏ qua câu chưa biết: sang câu sau dù chưa trả lời, chỉ khi không có dải phản hồi, câu cuối thì đứng yên', () => {
  const skip: PlayerAction = { type: 'skip' };
  assert.deepEqual(play(thcs, 1, pick(0), hint, retry, skip), openStep(thcs, 2));
  for (const state of [play(thcs, 1, pick(0), check), play(thcs, 1, hint), play(thcs, 4)]) assert.equal(reduce(thcs, state, skip), state);
});
test('bước lưu dở nằm ngoài bài thì đưa về trong khoảng', () => assert.deepEqual([openStep(thcs, 99).index, openStep(thcs, -1).index], [4, 0]));

test('mỗi bài mẫu giải được từ đầu tới cuối bằng đáp án của nó', () => {
  for (const file of readdirSync(LESSONS)) {
    const steps = lesson(file.replace('.json', ''));
    let state = openStep(steps, 0);
    steps.forEach((step, i) => {
      assert.equal(state.index, i);
      state = reduce(steps, reduce(steps, state, 'min' in step.answer ? drag(step.answer.min) : pick(step.answer.choice)), check);
      assert.equal(state.status, 'correct', `${file} ${step.id}`);
      assert.ok(canAdvance(step, state));
      state = reduce(steps, state, next);
    });
  }
});
