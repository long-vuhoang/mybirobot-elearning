import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Step, TheoryLesson, Widget } from 'contracts';
import { sliderOf } from 'contracts/slider';
import { corridorValues, relationOf, scoreOf, springResponse, walk, winnersOf } from './physics.ts';

const DIR = new URL('../../../../../content/lessons/', import.meta.url);
const steps = readdirSync(DIR).flatMap((file) => (JSON.parse(readFileSync(new URL(file, DIR), 'utf8')) as TheoryLesson).steps.map((step) => ({ step, where: `${file} ${step.id}` })));
const near = (a: number, b: number, within: number, message?: string): void => assert.ok(Math.abs(a - b) <= within, message ?? `${a} khác ${b}`);
/** Các nấc kéo được, chia thành trong và ngoài khoảng đáp án. */
function split(step: Step): { inside: number[]; outside: number[] } {
  const { min, max, step: by } = sliderOf(step.widget)!, answer = step.answer as { min: number; max: number };
  const all = Array.from({ length: Math.round((max - min) / by) + 1 }, (_, i) => min + i * by), ok = (v: number): boolean => v >= answer.min - 1e-9 && v <= answer.max + 1e-9;
  return { inside: all.filter(ok), outside: all.filter((v) => !ok(v)) };
}
const dragged = <T extends Widget['type']>(type: T) => steps.filter(({ step }) => step.widget.type === type && 'min' in step.answer) as { step: Step & { widget: Extract<Widget, { type: T }> }; where: string }[];

test('khớp: Kp 80 thì Kd 4 vừa hết vọt quá, tải 4 N·m làm lệch 2,9°', () => {
  const spring = { type: 'spring', adjust: 'kd', fixed: 80, targetDeg: 30, loadNm: 0, from: 0, min: 0, max: 8, step: 0.5 } as const;
  near(springResponse(spring, 4).overshoot, 0, 0.01);
  assert.ok(springResponse(spring, 3.5).overshoot > 0.05);
  near(springResponse({ ...spring, loadNm: 4 }, 4).error, 2.86, 0.05);
});
test('robot chưa khởi động thì đứng yên', () => assert.deepEqual([walk(['forward']).length, walk(['start', 'forward', 'left', 'forward']).at(-1)], [1, { x: 1, y: 1 }]));

test('bài bập bênh: đúng chỗ đáp án thì cân bằng', () => { for (const { step: { widget: w }, step, where } of dragged('seesaw')) for (const v of split(step).inside) near(w.leftKg * w.leftCm, w.rightKg * v, 1e-9, where); });
test('bài chấm điểm: trong khoảng đáp án luôn cùng một cách thắng, ngoài khoảng thì không', () => {
  for (const { step, where } of dragged('score')) {
    const { inside, outside } = split(step), winner = winnersOf(step.widget, inside[0]!);
    assert.equal(winner.length, 1, where);
    for (const v of inside) assert.deepEqual(winnersOf(step.widget, v), winner, `${where} ở ${v}`);
    for (const v of outside) assert.notDeepEqual(winnersOf(step.widget, v), winner, `${where} ở ${v}`);
  }
  assert.equal(scoreOf({ type: 'score', terms: [{ label: 'a', weight: 2 }, { label: 'b', weight: 0, penalty: true }], rows: [], adjust: 1, from: 0, min: 0, max: 1, step: 1 }, [3, 4], 1), 2);
});
test('bài hành lang: đáp án là lúc ô xuất phát vừa khác 0', () => { for (const { step, where } of dragged('qline')) { const { inside, outside } = split(step); assert.ok(corridorValues(step.widget, inside[0]!)[0]! > 0, where); assert.ok(outside.filter((v) => v < inside[0]!).every((v) => corridorValues(step.widget, v)[0] === 0), where); } });
test('bài đồ thị: đáp án là nấc sát vạch giới hạn nhất', () => {
  for (const { step, where } of dragged('relation')) {
    const { limit } = step.widget, { inside, outside } = split(step), gap = (v: number): number => Math.abs(relationOf(step.widget, v) - limit!.value);
    const best = Math.min(...[...inside, ...outside].map(gap));
    assert.ok(inside.some((v) => gap(v) - best < 1e-6), where);
  }
});
test('bài đường đi: chỉ đúng một chương trình tới cờ, và đó là đáp án', () => {
  for (const { step, where } of steps) if (step.widget.type === 'route') {
    const { goal, programs } = step.widget, reached = programs.flatMap((program, i) => { const end = walk(program).at(-1)!; return end.x === goal.x && end.y === goal.y ? [i] : []; });
    assert.deepEqual(reached, [(step.answer as { choice: number }).choice], where);
  }
});
