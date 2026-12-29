import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FRESH, readSaved } from './saved.ts';

test('lắp dở thì làm tiếp; đang ở bước bật thử thì về lắp mạch; dữ liệu hỏng hay vô lý thì bắt đầu lại', () => {
  const read = (value: unknown) => readSaved(JSON.stringify(value));
  assert.deepEqual(read({ step: 'shell', placed: 3, have: [] }), { step: 'shell', placed: 3, have: [] });
  assert.deepEqual(read({ step: 'power', placed: 5, have: ['imu', 'switch', 'lạ', 'imu'] }), { step: 'boards', placed: 5, have: ['switch', 'imu'] });
  assert.equal(read({ step: 'boards', placed: 2, have: [] }).step, 'shell', 'chưa đủ vỏ thì không vào lắp mạch được');
  for (const bad of [null, '', 'x', '[]', 'null', '{"placed":9,"have":[]}', '{"placed":-1,"have":[]}', '{"placed":1.5,"have":[]}', '{"placed":2}']) assert.deepEqual(readSaved(bad), FRESH, String(bad));
});
