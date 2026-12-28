import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answerOf, type BankQuestion, orderOf, originalOf, pickQuestions, questionOf } from './review.ts';

const question = (id: string, lessonId: string, choice = 0): BankQuestion => ({ id, lessonId, title: id, widget: { type: 'none' }, options: ['A', 'B', 'C'], answer: { choice }, feedback: { correct: 'đúng', wrong: 'sai' } });
/** Bốn bài, mỗi bài bốn câu, như ngân hàng thật. */
const BANK = ['b1', 'b2', 'b3', 'b4'].flatMap((lesson) => [1, 2, 3, 4].map((n) => question(`${lesson}.${n}`, lesson)));
const count = (ids: readonly string[]): Record<string, number> => { const found: Record<string, number> = {}; for (const id of ids) { const lesson = id.split('.')[0]!; found[lesson] = (found[lesson] ?? 0) + 1; } return found; };
const pick = (weak: string[] = [], previous: string[] = [], seed = 's', bank = BANK): string[] => pickQuestions(bank, 8, new Set(weak), new Set(previous), seed);
const SEEDS = Array.from({ length: 300 }, (_, i) => `seed ${i}`);

test('chọn đủ 8 câu khác nhau, lấy đều các bài; cùng lần ôn thì luôn ra như cũ, lần khác thì khác', () => {
  for (const seed of SEEDS) { const ids = pick([], [], seed); assert.equal(new Set(ids).size, 8); assert.deepEqual(Object.values(count(ids)), [2, 2, 2, 2]); }
  assert.deepEqual(pick([], [], 'x'), pick([], [], 'x'));
  assert.ok(new Set(SEEDS.map((seed) => pick([], [], seed).join())).size > 290);
});
test('ưu tiên câu của bài từng sai, thiếu thì lấy đều các bài còn lại', () => {
  for (const seed of SEEDS) {
    const one = count(pick(['b2'], [], seed)), three = count(pick(['b1', 'b2', 'b3'], [], seed));
    assert.equal(one.b2, 4);
    assert.ok(Object.values(one).every((n) => n >= 1), JSON.stringify(one));
    assert.deepEqual([three.b4, (three.b1 ?? 0) + (three.b2 ?? 0) + (three.b3 ?? 0)], [undefined, 8]);
  }
  assert.ok(SEEDS.some((seed) => !pick(['b2'], [], seed)[0]!.startsWith('b2')), 'câu của bài yếu không dồn hết lên đầu');
});
test('lần sau tránh các câu của lần ngay trước, kể cả khi mọi bài đều yếu; ngân hàng nhỏ thì đành lấy lại', () => {
  for (const seed of SEEDS) { const first = pick([], [], seed), second = pick(['b1', 'b2', 'b3', 'b4'], first, `${seed}'`); assert.deepEqual(second.filter((id) => first.includes(id)), []); }
  const small = BANK.slice(0, 10), first = pick([], [], 's', small), second = pick([], first, 't', small);
  assert.equal(new Set(second).size, 8);
  assert.equal(second.filter((id) => !first.includes(id)).length, 2, 'câu chưa gặp phải có mặt trước');
});
test('xáo lựa chọn: đáp án nằm đều ở ba vị trí, dù ngân hàng luôn để ở vị trí đầu', () => {
  const seen = [0, 0, 0];
  for (const seed of SEEDS) for (const one of BANK) seen[orderOf(seed, one).indexOf(0)]!++;
  for (const n of seen) assert.ok(Math.abs(n / 4800 - 1 / 3) < 0.03, seen.join('/'));
});
test('câu trả lời theo thứ tự đã xáo được chấm theo thứ tự gốc', () => {
  for (const seed of SEEDS.slice(0, 50)) {
    const one = question('q', 'b1', 2), shown = questionOf(seed, one).options!, at = shown.indexOf('C');
    for (const i of [0, 1, 2]) assert.deepEqual(answerOf(seed, one, originalOf(seed, one, i)!), { questionId: 'q', answer: i, correct: i === at, explanation: i === at ? 'đúng' : 'sai' });
  }
});
test('câu trả lời không thể có thì bị từ chối; câu kéo thanh trượt giữ nguyên con số', () => {
  const one = question('q', 'b1');
  for (const bad of [3, -1, 0.5, NaN, Infinity, '0', null, undefined, [0], 'length', '__proto__']) assert.equal(originalOf('s', one, bad), null, String(bad));
  const drag = { ...one, options: undefined, answer: { min: 2, max: 3 }, feedback: { correct: 'đúng', wrong: 'sai', tooHigh: 'cao', tooLow: 'thấp' } } as unknown as BankQuestion;
  assert.deepEqual([1, 2.5, 4].map((value) => answerOf('s', drag, originalOf('s', drag, value)!).explanation), ['thấp', 'đúng', 'cao']);
});
test('câu gửi xuống chỉ có đúng bốn phần, không có đáp án, lời giải thích hay bài gốc', () => assert.deepEqual(Object.keys(questionOf('s', question('q', 'b1'))), ['id', 'title', 'widget', 'options']));
