import assert from 'node:assert/strict';
import test from 'node:test';
import { attemptXps, chapterScore, levelOfGrade, scoreLabel, starsFrom, starXp, stepsToRedo, stepXps } from './scoring.mjs';
test('ví dụ chuẩn: 6/8 câu và 7/9 sao là 7,7', () => assert.equal(chapterScore({ correct: 6, questions: 8, stars: 7, maxStars: 9 }), 7.7));
test('đầy đủ là 10, không gì là 0', () => { assert.equal(chapterScore({ correct: 8, questions: 8, stars: 3, maxStars: 3 }), 10); assert.equal(chapterScore({ correct: 0, questions: 8, stars: 0, maxStars: 6 }), 0); });
test('chưa ôn chương thì chưa có điểm', () => assert.equal(chapterScore({ correct: null, questions: 8, stars: 3, maxStars: 3 }), null));
test('lớp 5 chỉ thấy nhận xét', () => assert.deepEqual([8, 7.9, 5, 4.9].map((s) => scoreLabel('lop5', s)), ['Hoàn thành tốt', 'Hoàn thành', 'Hoàn thành', 'Chưa hoàn thành']));
test('THCS thấy số có dấu phẩy', () => assert.equal(scoreLabel('thcs', 7.7), '7,7'));
test('cấp theo khối lớp, lớp 4 bị từ chối', () => { assert.deepEqual([5, 6, 9, 10, 12].map(levelOfGrade), ['lop5', 'thcs', 'thcs', 'thpt', 'thpt']); assert.throws(() => levelOfGrade(4)); });
test('sao cộng dồn', () => assert.deepEqual([[true, true, true], [true, false, true], [false, true, true]].map(starsFrom), [3, 1, 0]));

const steps = [{ id: 'đoán', guess: true, answer: { choice: 0 } }, { id: 'chọn', answer: { choice: 1 } }, { id: 'kéo', answer: { min: 2, max: 3 } }];
const right = (stepId) => ({ stepId, correct: true, usedHint: false }), wrong = (stepId) => ({ ...right(stepId), correct: false }), hinted = (stepId) => ({ ...right(stepId), usedHint: true });
const xp = (...attempts) => stepXps(steps, attempts);
test('XP: đoán 5, chọn 10, kéo 15', () => assert.deepEqual(xp(right('đoán'), right('chọn'), right('kéo')), { đoán: 5, chọn: 10, kéo: 15 }));
test('XP: từng sai hoặc xem gợi ý thì còn một nửa, làm tròn lên', () => {
  assert.deepEqual(xp(hinted('đoán'), wrong('chọn'), right('chọn'), wrong('kéo'), wrong('kéo'), right('kéo')), { đoán: 3, chọn: 5, kéo: 8 });
});
test('XP: chưa trả lời đúng thì chưa có, riêng câu đoán sai vẫn được một nửa', () => assert.deepEqual(xp(wrong('đoán'), wrong('chọn')), { đoán: 3 }));
test('XP: đoán sai rồi chọn lại ngay cho đúng vẫn là một nửa', () => assert.deepEqual(xp(wrong('đoán'), right('đoán')), { đoán: 3 }));
test('XP: học lại thì tính lại từ đầu và giữ lần tốt nhất', () => {
  assert.deepEqual(xp(wrong('đoán'), wrong('chọn'), right('chọn'), right('đoán'), right('chọn')), { đoán: 5, chọn: 10 });
  assert.deepEqual(xp(right('chọn'), wrong('chọn'), right('chọn')), { chọn: 10 });
});
const skipped = (stepId) => ({ ...wrong(stepId), answer: null });
test('XP: bỏ qua thì không có, quay lại làm sau thì tính lại từ đầu', () => {
  assert.deepEqual(xp(skipped('đoán'), wrong('chọn'), skipped('chọn')), {});
  assert.deepEqual(xp(wrong('chọn'), skipped('chọn'), right('chọn')), { chọn: 10 });
});
test('XP của từng lượt không phụ thuộc lần tốt nhất trước đó', () => {
  assert.deepEqual(attemptXps(steps, [right('chọn'), right('kéo'), wrong('chọn'), right('chọn'), skipped('kéo')]), [10, 15, 0, 5, 0]);
  assert.deepEqual(attemptXps(steps, [wrong('đoán'), right('đoán')]), [3, 0]);
});
const redo = (attempts, extra = {}) => stepsToRedo({ steps, ...extra }, attempts);
test('qua bài: trả lời đúng hết thì qua, dù câu nào cũng phải thử lại', () => assert.deepEqual(redo([wrong('chọn'), right('chọn'), hinted('kéo')]), []));
test('qua bài: bỏ qua hết hoặc chỉ làm câu đoán thì chưa qua, phải làm lại những câu bỏ qua', () => {
  assert.deepEqual(redo([right('đoán'), skipped('chọn'), skipped('kéo')]), ['chọn', 'kéo']);
  assert.deepEqual(redo([]), ['chọn', 'kéo']);
});
test('qua bài: bỏ một câu vẫn qua nếu các câu còn lại đủ điểm', () => {
  assert.deepEqual(redo([skipped('chọn'), right('kéo')]), []);
  assert.deepEqual(redo([right('chọn'), skipped('kéo')]), ['kéo']);
});
test('qua bài: câu hỏi thêm có XP nhưng không kéo lên cũng không kéo xuống', () => {
  const more = [...steps, { id: 'thêm', bonus: true, answer: { choice: 0 } }];
  assert.deepEqual(stepXps(more, [right('thêm')]), { thêm: 10 });
  assert.deepEqual(stepsToRedo({ steps: more }, [right('chọn'), right('kéo'), skipped('thêm')]), []);
  assert.deepEqual(stepsToRedo({ steps: more }, [right('thêm')]), ['chọn', 'kéo']);
});
test('qua bài: người soạn đặt ngưỡng cao hơn thì câu mới được một nửa cũng phải làm lại', () => {
  assert.deepEqual(redo([right('chọn'), hinted('kéo')], { passPercent: 80 }), ['kéo']);
  assert.deepEqual(redo([right('chọn'), right('kéo')], { passPercent: 100 }), []);
});
test('XP: câu đã bị bỏ khỏi bài thì không tính', () => assert.deepEqual(xp(right('câu cũ')), {}));
test('XP: mỗi sao mới 20, kém hơn lần trước thì không cộng', () => assert.deepEqual([[0, 3], [2, 3], [2, 2], [3, 1]].map(([before, after]) => starXp(before, after)), [60, 20, 0, 0]));
