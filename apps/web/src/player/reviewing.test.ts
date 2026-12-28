import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Review, ReviewAnswer, ReviewQuestion } from 'contracts';
import { answerIn, dragIn, graded, openQuestion, openReview, pickIn } from './reviewing.ts';

const pickOne = (id: string): ReviewQuestion => ({ id, title: id, widget: { type: 'none' }, options: ['A', 'B', 'C'] });
const drag: ReviewQuestion = { id: 'keo', title: 'Kéo', widget: { type: 'none' } }, questions = [pickOne('a'), pickOne('b'), pickOne('c')];
const answer = (questionId: string, given = 1): ReviewAnswer => ({ questionId, answer: given, correct: false, explanation: 'Vì vậy.' });
const review = (...answered: ReviewAnswer[]): Review => ({ id: 'r', chapterId: 'c', questions, answered });

test('mở ở câu đầu tiên chưa trả lời, kể cả khi các câu được trả lời không theo thứ tự', () => {
  assert.deepEqual([review(), review(answer('a')), review(answer('a'), answer('c')), review(answer('b'))].map((one) => openReview(one).index), [0, 1, 1, 0]);
});
test('đã trả lời hết mà chưa nộp: đứng ở câu cuối, hiện đúng câu đã trả lời', () => {
  const state = openReview(review(answer('a'), answer('b'), answer('c', 2)));
  assert.deepEqual([state.index, state.choice, state.result?.questionId], [2, 2, 'c']);
});
test('chưa chọn hay chưa kéo thì chưa có câu trả lời', () => {
  const state = openQuestion(questions, 0);
  assert.equal(answerIn(questions[0]!, state), null);
  assert.equal(answerIn(questions[0]!, pickIn(state, questions[0]!, 0)), 0);
  assert.equal(answerIn(drag, openQuestion([drag], 0)), null);
  assert.equal(answerIn(drag, dragIn(openQuestion([drag], 0), drag, 5)), 5);
});
test('đã chấm rồi thì không đổi câu trả lời được nữa', () => {
  const state = graded(openQuestion(questions, 0), questions[0]!, answer('a')), dragged = graded(openQuestion([drag], 0), drag, answer('keo', 7));
  assert.equal(pickIn(state, questions[0]!, 2), state);
  assert.equal(dragIn(dragged, drag, 3), dragged);
});
test('máy chủ đã giữ câu trả lời của lần gửi trước thì màn hiện câu đó, không hiện câu vừa bấm', () => {
  assert.equal(graded(pickIn(openQuestion(questions, 0), questions[0]!, 2), questions[0]!, answer('a', 1)).choice, 1);
  assert.equal(graded(openQuestion([drag], 0), drag, answer('keo', 7)).value, 7);
});
