import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
// @ts-expect-error tập lệnh JavaScript không có khai báo kiểu
import { renderLessonMap } from '../tools/build-lesson-map.mjs';

test('docs/lesson-map.md khớp với bài học hiện tại (nếu hỏng: npm run docs)', () => {
  assert.equal(readFileSync(new URL('../docs/lesson-map.md', import.meta.url), 'utf8'), renderLessonMap());
});
