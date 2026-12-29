import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readModel } from '../../../apps/web/src/scene3d/robots.ts';
import { BOARDS, type BoardId, type Link, LINKS, liftOf, MOTOR_OF, MOTOR_PIECES, kindOf, MOTORS, type Piece, PIECES, SAFE_VOLTS } from './parts.ts';
import { checkShell, codeOf, freeSlots, powerOn, type Slot, SLOTS, type Spots, WIRES, wiresOf } from './rules.ts';
import { TEXT } from './text.ts';

const without = (...gone: BoardId[]): BoardId[] => BOARDS.filter((one) => !gone.includes(one));
const JOINT_OF: Record<Piece, Link> = { rs02a: 'hip_pitch', rs02b: 'hip_roll', rs05a: 'hip_yaw', rs00a: 'knee', rs00b: 'ankle', hip_pitch: 'hip_pitch', hip_roll: 'hip_roll', hip_yaw: 'hip_yaw', knee: 'knee', ankle: 'ankle' };
const right: Spots = Object.fromEntries(PIECES.map((piece) => [piece, { slot: `left_${JOINT_OF[piece]}`, at: [0, 0, 0] }]));
const at = (slot: Slot | null) => ({ slot, at: [0, 0, 0] as const });
test('kiểm tra vỏ: chỉ đạt khi cả mười mảnh đúng chỗ; nói được mảnh nào thiếu, lơ lửng, sang nhầm chân hay đổi chỗ', () => {
  assert.deepEqual(checkShell(right), { good: true, missing: [], mistakes: [] });
  assert.deepEqual(checkShell({}).missing, PIECES);
  const { ankle: _, ...nine } = right;
  assert.deepEqual(checkShell({ ...nine, knee: at(null), hip_yaw: at('right_hip_yaw'), hip_pitch: at('left_hip_roll') }), { good: false, missing: ['ankle'], mistakes: [{ piece: 'hip_pitch', why: 'swapped', at: 'hip_roll' }, { piece: 'hip_yaw', why: 'otherLeg' }, { piece: 'knee', why: 'loose' }] });
});
test('động cơ: hai cái cùng loại đổi cho nhau vẫn đúng; nhầm loại thì biết là yếu quá hay to quá', () => {
  assert.equal(checkShell({ ...right, rs02a: at('left_hip_roll'), rs02b: at('left_hip_pitch'), rs00a: at('left_ankle'), rs00b: at('left_knee') }).good, true);
  assert.deepEqual(checkShell({ ...right, rs05a: at('left_knee'), rs00a: at('left_hip_yaw') }).mistakes, [{ piece: 'rs05a', why: 'weak', at: 'knee' }, { piece: 'rs00a', why: 'strong', at: 'hip_yaw' }]);
  assert.deepEqual(checkShell({ ...right, rs02a: at('right_hip_pitch') }).mistakes, [{ piece: 'rs02a', why: 'otherLeg' }]);
  assert.deepEqual(checkShell({ ...right, rs00b: at('left_hip_pitch'), rs02a: at('left_ankle') }).mistakes.map(({ why }) => why), ['strong', 'weak']);
});
test('chỗ gắn: mười khớp ở hai chân; động cơ và vỏ không tranh chỗ nhau, nhưng hai động cơ thì có', () => {
  assert.equal(SLOTS.length, 10);
  assert.deepEqual(freeSlots({}, 'knee'), SLOTS);
  assert.deepEqual(freeSlots(right, 'knee').filter((slot) => slot.startsWith('left')), ['left_knee'], 'chỗ của chính nó vẫn tính là trống');
  assert.deepEqual(freeSlots({ rs00a: at('left_knee'), hip_yaw: at('left_hip_yaw') }, 'rs05a').filter((slot) => slot.startsWith('left')), ['left_hip_pitch', 'left_hip_roll', 'left_hip_yaw', 'left_ankle']);
});
test('mảnh nào sai kiểu gì cũng có lời giải thích đọc được, không chỗ nào hở chữ undefined', () => {
  for (const piece of PIECES) for (const slot of [null, ...SLOTS]) for (const mistake of checkShell({ ...right, [piece]: at(slot) }).mistakes) { const said = TEXT.mistake(mistake); assert.ok(said.length > 25 && !/undefined/.test(said), said); }
  for (const piece of PIECES) { const { title, about, facts } = TEXT.info(piece); assert.ok(title && about.length > 30 && facts.length >= 2 && !/undefined|NaN/.test(JSON.stringify(facts)), piece); }
});
test('mã lỗi: mỗi nguyên nhân một mã, thiếu bộ não thì nói bộ não trước', () => {
  assert.deepEqual([powerOn(without('switch'), 36), powerOn(BOARDS, 72), powerOn(BOARDS, 12), powerOn(without('buck'), 36), powerOn(without('brain'), 36), powerOn(without('imu'), 36), powerOn(without('can'), 36), powerOn(without('radio'), 36), powerOn(BOARDS, 36)].map(codeOf), ['E01', 'E02', 'E03', 'E04', 'E05', 'E06', 'E07', 'E08', 'OK']);
  assert.equal(codeOf(powerOn(without('imu', 'brain'), 36)), 'E05');
});
test('khối vỏ nào cũng có trong mô hình 3D; ba loại động cơ có lưới riêng, đúng cỡ thật và trục hướng theo +y', () => {
  const read = (path: string) => { const file = readFileSync(new URL(path, import.meta.url)); return readModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer).meshes; };
  const names = read('../../../apps/web/src/scene3d/robots/biped.bin').map(({ part }) => part);
  for (const slot of SLOTS) assert.ok(names.includes(slot), slot);
  const motors = read('./motors.bin');
  assert.deepEqual(motors.map(({ part }) => part).sort(), Object.keys(MOTORS).sort());
  for (const { part, vertices } of motors) {
    const span = (axis: number): number => { let [low, high] = [Infinity, -Infinity]; for (let i = axis; i < vertices.length; i += 3) { low = Math.min(low, vertices[i]!); high = Math.max(high, vertices[i]!); } assert.ok(Math.abs(low + high) < 0.0005, 'tâm ở gốc'); return 1000 * (high - low); }, [wide, long] = MOTORS[part as keyof typeof MOTORS].size;
    assert.ok(Math.abs(span(0) - wide) < 1.5 && Math.abs(span(2) - wide) < 1.5 && Math.abs(span(1) - long) < 1.5, `${part}: ${span(0)} ${span(1)} ${span(2)}`);
  }
});
test('số động cơ khớp với robot thật: mười cái, mỗi khớp một cái', () => {
  for (const [id, { count }] of Object.entries(MOTORS)) { assert.equal(2 * LINKS.filter((link) => MOTOR_OF[link] === id).length, count, id); assert.equal(2 * MOTOR_PIECES.filter((piece) => kindOf(piece) === id).length, count, `mảnh ${id}`); }
  assert.deepEqual(SAFE_VOLTS, [24, 60]);
  assert.ok(Math.abs(liftOf(MOTORS.rs00) - 4.76) < 0.01);
});
test('dây chỉ hiện khi đủ hai đầu, lắp đủ thì hiện hết', () => {
  assert.deepEqual(wiresOf([]), []);
  assert.deepEqual(wiresOf(['brain']), []);
  assert.deepEqual(wiresOf(['switch', 'can']).map(({ from, to }) => `${from}-${to}`), ['battery-switch', 'switch-can', 'can-motors']);
  assert.deepEqual(wiresOf(BOARDS), WIRES);
});
test('bật điện: đủ thì đứng và nghe lệnh, thiếu USB thì đứng mà không nghe', () => {
  assert.deepEqual(powerOn(BOARDS, 36), { ending: 'good', cause: 'ok', missing: [] });
  assert.deepEqual(powerOn(without('radio'), 36), { ending: 'deaf', cause: 'noRadio', missing: ['radio'] });
});
test('bật điện: thiếu IMU, máy tính hay USB2CAN thì ngã, và kể đủ mọi khối còn thiếu', () => {
  for (const one of ['imu', 'brain', 'can'] as const) assert.deepEqual(powerOn(without(one), 36), { ending: 'fall', cause: 'missing', missing: [one] });
  assert.deepEqual(powerOn(without('imu', 'radio', 'can'), 36).missing, ['imu', 'can', 'radio']);
  assert.equal(powerOn(without('brain', 'buck'), 36).ending, 'fall', 'không có máy tính thì không có gì để cháy');
});
test('bật điện: 72 V hoặc thiếu mạch hạ áp thì nổ, 12 V thì yếu quá, không có công tắc thì chẳng có gì xảy ra ngoài ngã', () => {
  assert.deepEqual([powerOn(BOARDS, 72).cause, powerOn(BOARDS, 72).ending], ['highVolts', 'boom']);
  assert.deepEqual([powerOn(without('buck'), 36).cause, powerOn(without('buck'), 36).ending], ['noBuck', 'boom']);
  assert.deepEqual([powerOn(BOARDS, 12).cause, powerOn(BOARDS, 12).ending], ['lowVolts', 'fall']);
  assert.deepEqual([powerOn(without('switch'), 72).cause, powerOn(without('switch'), 72).ending], ['noSwitch', 'fall']);
});
test('kết quả nào cũng có lời giải thích, và chỉ đúng những khối còn thiếu', () => {
  for (let bits = 0; bits < 2 ** BOARDS.length; bits++) for (const volts of [12, 36, 72] as const) {
    const have = BOARDS.filter((_, i) => bits & (1 << i)), verdict = powerOn(have, volts), { title, text } = TEXT.verdict(verdict, volts, { you: 'em', You: 'Em', Me: 'Em' });
    assert.ok(title.length > 5 && title.length <= 40 && text.length > 10, `${title}: ${text}`);
    assert.match(codeOf(verdict), /^(OK|E0[1-8])$/);
    assert.equal(verdict.ending === 'good', have.length === BOARDS.length && volts === 36);
  }
});
