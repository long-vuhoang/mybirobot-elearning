import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Course } from 'contracts';
import { TOPICS, TOPICS_OF, topicsIn } from './topics.ts';

const lessons = ['lop5', 'thcs', 'thpt'].flatMap((level) => (JSON.parse(readFileSync(new URL(`../../../../../content/course.${level}.json`, import.meta.url), 'utf8')) as Course).chapters.flatMap((chapter) => chapter.lessons));
test('bài nào cũng có ít nhất một chủ đề, trừ bài ôn; không có mã bài nào thừa', () => {
  assert.deepEqual(Object.keys(TOPICS_OF).sort(), lessons.filter(({ kind }) => kind !== 'review').map(({ id }) => id).sort());
  for (const [id, topics] of Object.entries(TOPICS_OF)) assert.ok(topics.length > 0 && new Set(topics).size === topics.length, id);
});
test('cấp nào cũng có bài học tăng cường; bài huấn luyện 2D nào cũng thuộc chủ đề đó', () => {
  for (const level of ['lop5', 'thcs', 'thpt']) { const found = topicsIn(lessons.filter(({ id }) => id.startsWith(level)).map(({ id }) => id)); assert.equal(found[0], 'rl', level); assert.deepEqual(found, TOPICS.filter((topic) => found.includes(topic))); }
  for (const { id, kind, status } of lessons) if (kind === 'lab2d' && status === 'ready') assert.ok(TOPICS_OF[id]!.includes('rl'), id);
});
