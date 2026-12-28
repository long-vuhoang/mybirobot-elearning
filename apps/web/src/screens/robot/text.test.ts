import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { TEXT } from './text.ts';

const source = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
test('bộ phận, sticker và phụ kiện nào cũng có tên tiếng Việt, không thừa tên nào', () => {
  for (const name of ['biped', 'arms'] as const) {
    const file = readFileSync(new URL(`../../scene3d/robots/${name}.bin`, import.meta.url)), parts = [...new Set((JSON.parse(file.subarray(4, 4 + file.readUInt32LE(0)).toString('utf8')) as { meshes: { part: string }[] }).meshes.map(({ part }) => part))];
    assert.deepEqual(Object.keys(TEXT.partNames[name]).sort(), parts.sort());
  }
  assert.deepEqual(Object.keys(TEXT.wear).sort(), [...source('../../scene3d/dress.ts').matchAll(/^ {2}'(\w+\/\w+)':/gm)].map(([, key]) => key!).sort());
  assert.deepEqual([...new Set(Object.keys(TEXT.wear).map((key) => key.split('/')[0]!))].sort(), Object.keys(TEXT.slots).sort());
});
