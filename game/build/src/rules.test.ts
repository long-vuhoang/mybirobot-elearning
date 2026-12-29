import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readModel } from '../../../apps/web/src/scene3d/robots.ts';
import { belongs, BOARDS, type BoardId, LINKS, liftOf, MOTOR_OF, MOTORS, SAFE_VOLTS } from './parts.ts';
import { blockerOf, powerOn, WIRES, wiresOf } from './rules.ts';
import { TEXT } from './text.ts';

const without = (...gone: BoardId[]): BoardId[] => BOARDS.filter((one) => !gone.includes(one));
test('lắp vỏ: phải lắp từ hông xuống, khối nào cũng nói được nó đang chờ khối nào', () => {
  assert.deepEqual(LINKS.map((link) => blockerOf(link, 0)), [null, 'hip_pitch', 'hip_pitch', 'hip_pitch', 'hip_pitch']);
  assert.deepEqual(LINKS.map((link) => blockerOf(link, 3)), [null, null, null, null, 'knee']);
});
test('khối nào cũng có trong mô hình 3D, và không lưới nào của chân bị bỏ sót', () => {
  const file = readFileSync(new URL('../../../apps/web/src/scene3d/robots/biped.bin', import.meta.url)), names = readModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer).meshes.map(({ part }) => part);
  for (const side of ['left', 'right'] as const) for (const link of LINKS) assert.ok(names.some((name) => belongs(name, side, link)), `${side} ${link}`);
  assert.deepEqual(names.filter((name) => !['base', 'battery'].includes(name) && !(['left', 'right'] as const).some((side) => LINKS.some((link) => belongs(name, side, link)))), []);
});
test('số động cơ khớp với robot thật: mười cái, mỗi khớp một cái', () => {
  for (const [id, { count }] of Object.entries(MOTORS)) assert.equal(2 * LINKS.filter((link) => MOTOR_OF[link] === id).length, count, id);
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
    assert.equal(verdict.ending === 'good', have.length === BOARDS.length && volts === 36);
  }
});
