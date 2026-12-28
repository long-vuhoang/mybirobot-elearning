import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Lab2dLesson } from 'contracts';
import { CARDS, starsOf, train, weightedReward, type Weights } from 'lab2d';
import { VOICES } from '../lang/index.ts';
import { remarkOn, resultOf } from './remark.ts';
import { type Problem, problemOf, rewardOf, RewardProblem, startPayload } from './reward.ts';
import { grade } from './stars.ts';
import { type Outcome, training } from './training.ts';

const lessonOf = (id: string): Lab2dLesson => JSON.parse(readFileSync(new URL(`../../../../content/labs/${id}.json`, import.meta.url), 'utf8')) as Lab2dLesson;
const KID = lessonOf('lop5.c5.b3'), THCS = lessonOf('thcs.c5.b2'), THPT = lessonOf('thpt.c4.b3');
function runAll(reward: ReturnType<typeof rewardOf>, seeds: number[]): { steps: number; outcome: Outcome } {
  const run = training(reward, seeds);
  for (let steps = 0; ; steps++) { const step = run.next(); if (step.done) return { steps, outcome: step.value }; }
}
const weights = ([up, spin, force]: readonly [number, number, number]) => rewardOf({ kind: 'lab2d', mode: 'sliders', weights: { up, spin, force } });
const code = (body: string) => rewardOf({ kind: 'lab2d', mode: 'code', code: body });
const problemIn = (run: () => unknown): Problem => { try { run(); } catch (error) { assert.ok(error instanceof RewardProblem); return error.problem; } return assert.fail('phải báo lỗi'); };

test('huấn luyện theo khối ra đúng kết quả của lab2d, từng số một', () => {
  for (const w of [{ up: 1, spin: 0, force: 0 }, { up: 1, spin: 0.2, force: 0.1 }, { up: 0.2, spin: 0.6, force: 0 }] satisfies Weights[]) {
    const { steps, outcome } = runAll(weightedReward(w), [1]), expected = train(weightedReward(w), 1);
    assert.equal(steps, 30);
    assert.deepEqual(outcome.results, [{ wins: expected.wins, meanTorque: expected.meanTorque }]);
    assert.deepEqual(outcome.trials, expected.trials);
  }
});

test('ba bài mẫu ra đúng bảng kết quả chuẩn ở docs/07', () => {
  const kid = CARDS.map(({ id }) => grade(KID, runAll(rewardOf({ kind: 'lab2d', mode: 'cards', card: id }), KID.seeds).outcome));
  assert.deepEqual(kid.map(({ stars, measured }) => [stars, measured.wins]), [[0, 0], [0, 0], [3, 10]]);
  const thcs = ([[0.2, 0.6, 0], [1, 0, 0], [1, 0.2, 0.1]] as const).map((w) => grade(THCS, runAll(weights(w), THCS.seeds).outcome));
  assert.deepEqual(thcs.map(({ stars, measured }) => [stars, measured.wins]), [[0, 0], [2, 10], [3, 8]]);
  assert.deepEqual(thcs.slice(1).map(({ measured }) => measured.meanTorque.toFixed(2)), ['1.10', '0.63']);
  const { outcome } = runAll(code(THPT.start.code!), THPT.seeds);
  assert.deepEqual(outcome.results.map(({ wins }) => wins), [8, 10, 9]);
  assert.equal(grade(THPT, outcome).stars, 3);
});

test('điều kiện sao trong nội dung khớp cách tính của lab2d', () => {
  for (const wins of [0, 4, 5, 7, 8, 10]) for (const meanTorque of [0.5, 0.9, 0.91]) assert.equal(grade(THCS, { results: [{ wins, meanTorque }] }).stars, starsOf([{ wins, meanTorque }]), `${wins} lần, ${meanTorque} N·m`);
  assert.equal(grade(THPT, { results: [{ wins: 10, meanTorque: 0.5 }, { wins: 4, meanTorque: 0.5 }] }).stars, 0, 'tính theo seed kém nhất');
});

test('lỗi trong hàm phần thưởng thành lý do nói được', () => {
  assert.equal(problemIn(() => code('function reward( {')).reason, 'syntax');
  assert.deepEqual(problemIn(() => code('function thuong() { return 1; }')), { reason: 'name', detail: 'reward' });
  assert.deepEqual(problemIn(() => code('function reward({ angle }) { return goc; }')), { reason: 'name', detail: 'goc' });
  assert.deepEqual(problemIn(() => code('const reward = 5;')), { reason: 'name', detail: 'reward' });
  for (const value of ['"1"', 'NaN', '1 / 0', 'undefined']) assert.equal(problemIn(() => code(`function reward() { return ${value}; }`)).reason, 'not-number', value);
  assert.deepEqual(problemIn(() => code('function reward() { throw new Error("hỏng"); }')), { reason: 'threw', detail: 'hỏng' });
  assert.deepEqual(problemOf(new ReferenceError("Can't find variable: goc")), { reason: 'name', detail: 'goc' }, 'cách viết của Safari');
});
test('chỉ hỏng ở vài trạng thái cũng bị phát hiện khi đang học', () => {
  const reward = code('function reward({ angle }) { return angle > 3.1 ? NaN : 1; }');
  assert.equal(problemIn(() => runAll(reward, [1])).reason, 'not-number');
});

test('bản nháp hỏng hoặc khác chế độ thì lấy trạng thái đầu của bài', () => {
  const start = startPayload(THCS);
  assert.deepEqual(start, { kind: 'lab2d', mode: 'sliders', weights: { up: 0.2, spin: 0.6, force: 0 } });
  for (const bad of [null, 'x', { mode: 'code', code: 'x' }, { mode: 'sliders' }, { mode: 'sliders', weights: { up: 9, spin: 0, force: 0 } }]) assert.deepEqual(startPayload(THCS, bad), start);
  const saved = { kind: 'lab2d', mode: 'sliders', weights: { up: 1, spin: -0.5, force: 0.1 } };
  assert.deepEqual(startPayload(THCS, saved), saved);
  assert.deepEqual(startPayload(KID, { mode: 'cards', card: 'khong-co' }), { kind: 'lab2d', mode: 'cards', card: 'spin' });
  assert.deepEqual(startPayload(THPT, { mode: 'code', code: '' }), { kind: 'lab2d', mode: 'code', code: '' });
});

test('nhận xét theo hành vi của con lắc', () => {
  const said = (lesson: Lab2dLesson, wins: number, meanTorque: number, meanSpeed = 0, highest = 1, kid = false) => remarkOn(lesson, { meanSpeed, highest }, grade(lesson, { results: lesson.seeds.map(() => ({ wins, meanTorque })) }), kid, kid ? VOICES.lop5 : lesson === THPT ? VOICES.thpt : VOICES.thcs);
  assert.match(said(THCS, 0, 1, 3.6)[0], /quay tít/);
  assert.match(said(THCS, 0, 1, 0, -0.1)[0], /nằm im/);
  assert.match(said(THCS, 3, 1)[0], /Mới đứng vững 3 trên 10/);
  assert.match(said(THCS, 5, 0.5)[1], /ít nhất 8 lần/);
  assert.match(said(THCS, 9, 1.1)[1], /1,10 N·m.*không quá 0,9 N·m/);
  assert.match(said(THCS, 8, 0.63)[0], /lại ít tốn lực/);
  assert.match(said(THPT, 8, 0.66)[0], /Cả ba lần huấn luyện/);
  assert.match(said(THPT, 5, 0.66)[1], /kém nhất trong ba/);
  assert.match(said(THPT, 0, 1, 4)[1], /thứ bạn thật sự muốn/);
  const kid = [said(KID, 10, 1, 0, 1, true), said(KID, 0, 1, 5, 1, true), said(KID, 0, 0, 0, -1, true)].flat().join(' ');
  assert.doesNotMatch(kid, /N·m|mô-men/, 'lớp 5 không thấy đơn vị mô-men');
});

test('màn Kết quả liệt kê từng điều kiện kèm số đo', () => {
  const result = resultOf(grade(THCS, { results: [{ wins: 10, meanTorque: 1.1 }] }), false);
  assert.equal(result.stars, 2);
  assert.deepEqual(result.lines.map(({ value, passed }) => [value, passed]), [['10 lần', true], ['10 lần', true], ['1,10 N·m', false]]);
  assert.equal(resultOf(grade(KID, { results: [{ wins: 10, meanTorque: 1 }] }), true).lines.length, 1);
});
