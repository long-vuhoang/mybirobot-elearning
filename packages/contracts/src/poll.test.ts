import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answersFault, isPrivate, optionsOf, POLL_LIMITS, pollFault, tidyPoll } from './poll.ts';
import type { PollDraft, PollQuestion } from './types.ts';

const YES: PollQuestion = { id: 'c1', ask: 'Em có thích không?', kind: 'yes_no', options: [], other: false }, ONE: PollQuestion = { id: 'c2', ask: 'Lúc nào?', kind: 'one', options: ['Sáng', 'Chiều'], other: true }, MANY: PollQuestion = { id: 'c3', ask: 'Làm gì?', kind: 'many', options: ['Lắp', 'Viết', 'Vẽ'], other: true };
const draft = (questions: PollQuestion[], title = 'Câu lạc bộ'): PollDraft => ({ title, picture: 'kitten', questions });

test('dọn phiếu: bỏ khoảng trắng và ký tự ẩn, bỏ đáp án trống, đánh lại mã; câu Có / Không không giữ đáp án hay ô Khác', () => {
  const { title, questions } = tidyPoll(draft([{ ...ONE, id: 'x', ask: '  Lúc\u200b  nào? ', options: [' Sáng', '', '  ', 'Chiều '] }, { ...YES, id: 'x', options: ['a', 'b'], other: true }], ' Câu  lạc bộ '));
  assert.deepEqual([title, questions], ['Câu lạc bộ', [{ ...ONE, id: 'c1' }, { ...YES, id: 'c2' }]]);
});
test('phiếu chưa dùng được thì nói rõ câu nào, thiếu gì', () => {
  assert.equal(pollFault(draft([YES, ONE, MANY])), null);
  const long = (n: number): string => 'a'.repeat(n), many = (n: number): string[] => Array.from({ length: n }, (_, i) => `Ý ${i}`);
  for (const [bad, says] of [
    [draft([YES], ''), /chưa có tên/], [draft([YES], long(81)), /Tên phiếu dài/], [draft([]), /chưa có câu/], [draft(Array(11).fill(YES)), /tối đa 10 câu/],
    [draft([YES, { ...YES, ask: '' }]), /^Câu 2 chưa có nội dung/], [draft([{ ...YES, ask: long(201) }]), /^Câu 1 dài/],
    [draft([{ ...ONE, options: ['Sáng'] }]), /ít nhất 2 đáp án/], [draft([{ ...ONE, options: many(9) }]), /quá 8 đáp án/], [draft([{ ...ONE, options: ['a', long(81)] }]), /đáp án dài/], [draft([{ ...ONE, options: ['Sáng', 'SÁNG'] }]), /giống nhau/],
  ] as const) assert.match(pollFault(bad) ?? '(không báo lỗi)', says);
});
test('nhận ra số điện thoại, email, đường dẫn; không bắt nhầm câu bình thường', () => {
  for (const text of ['0912345678', 'gọi 0912 345 678 nhé', '+84 912.345.678', '(028) 3823-1234', '０９１２３４５６７８', 'my@gmail.com', 'my @truong.vn@x', 'https://a.b', 'www.abc', 'vào facebook.com xem']) assert.equal(isPrivate(text), true, text);
  for (const text of ['Chiều Chủ nhật', 'Từ 15h30 tới 17h00', 'Lớp 8A1, 8A2, 8A3', 'năm 2026 - 2027', 'Thứ 2, 4, 6', 'Em thích robot.Vui lắm', '100% đồng ý']) assert.equal(isPrivate(text), false, text);
});
test('câu trả lời phải khớp với phiếu', () => {
  const all = [YES, ONE, MANY], good = [{ questionId: 'c1', picks: [1], other: null }, { questionId: 'c2', picks: [], other: 'Tối' }, { questionId: 'c3', picks: [0, 2], other: 'Ngủ' }], swap = (i: number, change: object) => good.map((one, at) => (at === i ? { ...one, ...change } : one));
  assert.equal(answersFault(all, good), null);
  for (const bad of [good.slice(1), [good[1]!, good[0]!, good[2]!], swap(0, { picks: [2] }), swap(0, { picks: [-1] }), swap(0, { picks: [0.5] }), swap(0, { picks: [] }), swap(0, { picks: [0, 1] }), swap(0, { picks: [], other: 'x' }), swap(1, { picks: [0] }), swap(1, { other: '' }), swap(1, { other: 'a'.repeat(POLL_LIMITS.other + 1) }), swap(2, { picks: [0, 0] }), swap(2, { picks: [], other: null })]) assert.equal(answersFault(all, bad), 'shape', JSON.stringify(bad));
  assert.equal(answersFault(all, swap(1, { other: 'gọi 0912345678' })), 'private');
  assert.deepEqual([optionsOf(YES), optionsOf(ONE)], [['Có', 'Không'], ['Sáng', 'Chiều']]);
});
