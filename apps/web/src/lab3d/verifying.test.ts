import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { VerifyTask } from 'contracts';
import { framesFrom, shapesFrom } from './replay.ts';
import { heatOf, levelText, readAnswers, type Report, resultOfVerify } from './verifying.ts';

const file = (path: string): Buffer => readFileSync(new URL(`../../../../${path}`, import.meta.url)), json = <T,>(path: string): T => JSON.parse(file(path).toString('utf8')) as T;
const task = json<VerifyTask>('content/labs/thpt.c5.b2.json'), report = json<Report>('policies/walk-default/verify.json');

test('mức viết theo kiểu Việt Nam, có đơn vị', () => {
  assert.deepEqual([levelText({ unit: '' }, 0.1), levelText({ unit: 'ms' }, 30), levelText({ unit: '%' }, 0.7), levelText({ unit: 'kg' }, 0)], ['0,1', '30 ms', '70%', '0 kg']);
});
test('màu ô theo docs/05', () => assert.deepEqual([10, 9, 8, 1, 0].map((n) => heatOf(n, 10)), ['good', 'good', 'mid', 'mid', 'bad']));

test('bản nháp: giữ phần còn hợp, bỏ phần hỏng hay của gói policy cũ', () => {
  const empty = { step: 1, weakest: null, thresholds: {}, note: '' };
  for (const bad of [null, undefined, 5, 'x', [], { weakest: 9, step: 3 }, { thresholds: { delayMs: 25, la: 1, constructor: 1 }, note: 4 }]) assert.deepEqual(readAnswers(bad, task, report), empty, JSON.stringify(bad));
  const good = { step: 3, weakest: 1, thresholds: { delayMs: 30, friction: null }, note: 'Chậm 30 ms' };
  assert.deepEqual(readAnswers(JSON.parse(JSON.stringify(good)), task, report), good);
  assert.equal(readAnswers({ ...good, weakest: null }, task, report).step, 1);
});
test('màn Kết quả nói từng câu đúng hay chưa', () => {
  const verify = { weakest: true, thresholds: 3, of: 4, note: 'held' as const }, { title, closing, lines } = resultOfVerify({ stars: 1, message: 'Vì vậy.', verify });
  assert.deepEqual([title, closing, ...lines.map(({ value, passed }) => [value, passed])], ['Đã tìm ra điểm yếu của policy', 'Vì vậy.', ['Đúng', true], ['Đúng 3 trên 4', false], ['Cần đủ hai sao trước', false]]);
  assert.equal(resultOfVerify({ stars: 0, message: '', verify: { ...verify, weakest: false } }).title, 'Chưa phải điểm yếu nhất');
});
test('mọi bản phát lại của mọi ô đọc được và khớp với hình robot', () => {
  const shapes = shapesFrom(json('policies/walk-default/shapes.json'));
  assert.ok(shapes.some(({ mesh }) => mesh && mesh.vertices.length % 3 === 0 && mesh.indices.length % 3 === 0 && Math.max(...mesh.indices.subarray(0, 3000)) < mesh.vertices.length / 3));
  for (const { cells } of report.axes) for (const { replay } of cells) {
    const data = file(`policies/walk-default/${replay!.file}`), frames = framesFrom(new Uint8Array(data).buffer, shapes.length, report.replayHz);
    assert.ok(frames.length > 20 && frames.every(({ poses }) => poses.every(Number.isFinite)), replay!.file);
    if (replay!.fellAt !== null) assert.ok(Math.abs(frames.at(-1)!.time - replay!.fellAt) < 1, `${replay!.file}: ${frames.at(-1)!.time} và ${replay!.fellAt}`);
  }
  assert.throws(() => framesFrom(new ArrayBuffer(40), shapes.length, 12.5));
});
