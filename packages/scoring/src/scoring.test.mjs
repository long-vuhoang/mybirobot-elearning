import assert from 'node:assert/strict';
import test from 'node:test';
import { chapterScore, levelOfGrade, scoreLabel, starsFrom, starXp, stepXps } from './scoring.mjs';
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
test('XP: câu đã bị bỏ khỏi bài thì không tính', () => assert.deepEqual(xp(right('câu cũ')), {}));
test('XP: mỗi sao mới 20, kém hơn lần trước thì không cộng', () => assert.deepEqual([[0, 3], [2, 3], [2, 2], [3, 1]].map(([before, after]) => starXp(before, after)), [60, 20, 0, 0]));
