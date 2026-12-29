import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LINKS } from './parts.ts';
import { FRESH, readSaved } from './saved.ts';

const JOINTS = { rs02a: 'hip_pitch', rs02b: 'hip_roll', rs05a: 'hip_yaw', rs00a: 'knee', rs00b: 'ankle' };
const whole: Record<string, object> = Object.fromEntries([...Object.entries(JOINTS), ...LINKS.map((link) => [link, link])].map(([piece, joint]) => [piece, { slot: `left_${joint}`, at: [0, 0, 0] }])), wrong = { ...whole, knee: { slot: null, at: [0.2, 0, 0.1] } };
test('lắp dở thì làm tiếp, kể cả đang lắp sai; đang ở bước bật thử thì về lắp mạch; dữ liệu cũ, hỏng hay vô lý thì bỏ', () => {
  const read = (value: unknown) => readSaved(JSON.stringify(value));
  assert.deepEqual(read({ step: 'shell', spots: wrong, have: [] }), { step: 'shell', spots: wrong, have: [] });
  assert.deepEqual(read({ step: 'power', spots: whole, have: ['imu', 'switch', 'lạ', 'imu'] }), { step: 'boards', spots: whole, have: ['switch', 'imu'] });
  // Bản web cũ chỉ có năm khối vỏ, chưa có động cơ rời: phải quay lại lắp nốt.
  assert.equal(read({ step: 'boards', spots: Object.fromEntries(LINKS.map((link) => [link, whole[link]])), have: [] }).step, 'shell');
  assert.equal(read({ step: 'boards', spots: wrong, have: [] }).step, 'shell', 'vỏ chưa đúng thì không vào lắp mạch được');
  assert.deepEqual(read({ step: 'shell', spots: { knee: { slot: 'lạ', at: [0, 0, 0] }, ankle: { slot: null, at: [0, 'x', 0] }, hip_yaw: { slot: null, at: [99, 0, 0] } }, have: [] }).spots, {});
  for (const bad of [null, '', 'x', '[]', 'null', '{"placed":3,"have":[]}', '{"spots":1,"have":[]}', '{"spots":{}}']) assert.deepEqual(readSaved(bad), FRESH, String(bad));
});
