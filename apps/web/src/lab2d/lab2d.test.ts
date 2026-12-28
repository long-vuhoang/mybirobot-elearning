import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Lab2dLesson } from 'contracts';
import { grade, type Lab2dPayload, training } from 'grading/lab2d';
import { VOICES } from '../lang/index.ts';
import { remarkOn, resultOf } from './remark.ts';
import { startPayload } from './draft.ts';
import { readReport } from './report.ts';

const lessonOf = (id: string): Lab2dLesson => JSON.parse(readFileSync(new URL(`../../../../content/labs/${id}.json`, import.meta.url), 'utf8')) as Lab2dLesson;
const KID = lessonOf('lop5.c5.b3'), THCS = lessonOf('thcs.c5.b2'), THPT = lessonOf('thpt.c4.b3'), CART = lessonOf('thpt.c4.b4');

const cart = (steps: number[]) => steps.map((n) => ({ env: 'cartpole' as const, steps: n })), pendulum = (wins: number, meanTorque: number) => ({ env: 'pendulum' as const, wins, meanTorque });

test('bản nháp hỏng hoặc khác chế độ thì lấy trạng thái đầu của bài', () => {
  const start = startPayload(THCS);
  assert.deepEqual(start, { kind: 'lab2d', mode: 'sliders', weights: { up: 0.2, spin: 0.6, force: 0 } });
  for (const bad of [null, 'x', { mode: 'code', code: 'x' }, { mode: 'sliders' }, { mode: 'sliders', weights: { up: 9, spin: 0, force: 0 } }]) assert.deepEqual(startPayload(THCS, bad), start);
  const saved = { kind: 'lab2d', mode: 'sliders', weights: { up: 1, spin: -0.5, force: 0.1 } };
  assert.deepEqual(startPayload(THCS, saved), saved);
  assert.deepEqual(startPayload(KID, { mode: 'cards', card: 'khong-co' }), { kind: 'lab2d', mode: 'cards', card: 'spin' });
  const network = THPT.start.network!;
  assert.deepEqual(startPayload(THPT, { mode: 'code', code: '' }), { kind: 'lab2d', mode: 'code', code: '', network });
  assert.deepEqual(startPayload(THPT, { mode: 'code', code: '', network: { ...network, hidden: 16 } }), { kind: 'lab2d', mode: 'code', code: '', network: { ...network, hidden: 16 } });
  assert.deepEqual(startPayload(CART, { mode: 'code', code: '', network }), { kind: 'lab2d', mode: 'code', code: '', network: CART.start.network }, 'mức của con lắc không dùng được cho xe đẩy');
});

test('nhận xét theo hành vi của con lắc', () => {
  const said = (lesson: Lab2dLesson, wins: number, meanTorque: number, meanSpeed = 0, highest = 1, kid = false) => remarkOn(lesson, { env: 'pendulum', meanSpeed, highest }, grade(lesson, lesson.seeds.map(() => pendulum(wins, meanTorque))), kid, kid ? VOICES.lop5 : lesson === THPT ? VOICES.thpt : VOICES.thcs);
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
  const result = resultOf(grade(THCS, [pendulum(10, 1.1)]), false);
  assert.equal(result.stars, 2);
  assert.deepEqual(result.lines.map(({ value, passed }) => [value, passed]), [['10 lần', true], ['10 lần', true], ['1,10 N·m', false]]);
  assert.equal(resultOf(grade(KID, [pendulum(10, 1)]), true).lines.length, 1);
  const onCart = resultOf(grade(CART, cart([500, 500, 430])), false);
  assert.equal(onCart.title, 'Xe đã giữ được gậy');
  assert.deepEqual(onCart.lines.map(({ label, value, passed }) => [label, value, passed]), [['Giữ gậy trung bình từ 200 bước', '477 bước', true], ['Giữ gậy trung bình từ 475 bước', '477 bước', true], ['Seed nào cũng giữ từ 475 bước', '430 bước', false]]);
});
test('nhận xét của xe đẩy', () => {
  const said = (steps: number[]) => remarkOn(CART, { env: 'cartpole' }, grade(CART, cart(steps)), false, VOICES.thpt).join(' | ');
  assert.match(said([10, 10, 10]), /Gậy đổ sau trung bình 10 bước \| .*từ 200/);
  assert.match(said([300, 300, 300]), /trung bình 300 trên 500 bước \| .*từ 475 bước/);
  assert.match(said([500, 500, 430]), /Seed kém nhất mới được 430 bước/);
  assert.match(said([500, 496.4, 500]), /Cả ba seed đều giữ được gậy từ 496 bước/);
});

// ───────────── Tin từ Worker, nơi code học sinh cũng gửi tin được ─────────────
const play = { env: 'pendulum', path: [[3, 0, 2]] }, round = { share: 0.1, games: 5, score: 0, loss: 0.2, play };
const result = { env: 'pendulum', wins: 10, meanTorque: 0.5, meanSpeed: 1, highest: 1, trials: Array.from({ length: 10 }, () => ({ stood: true, path: [[0, 0, 0]] })) };
const cartResult = { env: 'cartpole', steps: 1, trials: Array.from({ length: 10 }, () => [[0, 0, 10]]) };
test('tin đúng khuôn thì được dùng nguyên vẹn', () => {
  for (const good of [{ kind: 'ready' }, { kind: 'alive' }, { kind: 'round', round }, { kind: 'round', round: { ...round, loss: Infinity } }, { kind: 'done', result }, { kind: 'failed', problem: { reason: 'not-number' } }, { kind: 'failed', problem: { reason: 'threw', detail: 'x' } }]) assert.equal(readReport(good, 'pendulum'), good);
  assert.ok(readReport({ kind: 'done', result: cartResult }, 'cartpole'));
});
test('tin hỏng, thiếu phần, hoặc của môi trường khác thì bị bỏ', () => {
  const broken: unknown[] = [
    null, undefined, 'done', 5, [], {}, { kind: 'verified' },
    ...[null, {}, { ...round, share: NaN }, { ...round, score: '5' }, { ...round, loss: null }, { ...round, play: null }, { ...round, play: { env: 'pendulum', path: [] } }, { ...round, play: { env: 'pendulum', path: [[1, 2]] } }, { ...round, play: { env: 'cartpole', path: [[0, 0, 10]] } }].map((bad) => ({ kind: 'round', round: bad })),
    ...[null, {}, cartResult, { ...result, wins: undefined }, { ...result, meanTorque: NaN }, { ...result, trials: [] }, { ...result, trials: [...result.trials.slice(1), null] }, { ...result, trials: [...result.trials.slice(1), { stood: true, path: [] }] }].map((bad) => ({ kind: 'done', result: bad })),
    ...[undefined, null, {}, { reason: 'stuck' }, { reason: 'constructor' }, { reason: 'threw' }, { reason: 'name', detail: 5 }].map((problem) => ({ kind: 'failed', problem })),
  ];
  for (const bad of broken) assert.equal(readReport(bad, 'pendulum'), null, JSON.stringify(bad));
});
test('tin thật của cả hai môi trường không bao giờ bị bỏ nhầm, kể cả khi phần thưởng lớn hết cỡ', () => {
  const payloads: [Lab2dLesson, Lab2dPayload][] = [[KID, startPayload(KID)], [CART, startPayload(CART)], [THPT, { ...startPayload(THPT), mode: 'code', code: 'function reward() { return Number.MAX_VALUE; }' } as Lab2dPayload]];
  for (const [{ env, seeds }, payload] of payloads) {
    const run = training(env, payload, seeds[0]!);
    let rounds = 0;
    for (let step = run.next(); ; step = run.next()) {
      // Qua postMessage thì tin bị chép lại, nên thử trên bản chép.
      if (step.done) { assert.ok(readReport(structuredClone({ kind: 'done', result: step.value }), env), env); break; }
      if (step.value) { rounds++; assert.ok(readReport(structuredClone({ kind: 'round', round: step.value }), env), `${env}, đợt ${rounds}`); }
    }
    assert.ok(rounds > 0, 'phải có đợt học thì mới thử được gì');
  }
});
