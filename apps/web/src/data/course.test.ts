import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Course } from 'contracts';
import { hueOf, lessonsOf, shortName, visibleCourse } from './course.ts';
import { progressOf } from './fake.ts';

const load = (level: string): Course => JSON.parse(readFileSync(new URL(`../../../../content/course.${level}.json`, import.meta.url), 'utf8')) as Course;

test('bản phát triển hiện đủ 25, 25 và 24 bài', () => {
  assert.deepEqual(['lop5', 'thcs', 'thpt'].map((level) => lessonsOf(visibleCourse(load(level), true)).length), [25, 25, 24]);
});
test('bản phát hành ẩn cả chương còn bài chưa có nội dung hoặc chưa có màn để học', () => {
  const course = load('thcs'), every = ['theory', 'lab2d', 'lab3d', 'verify', 'review'] as const;
  course.chapters.forEach((chapter, i) => chapter.lessons.forEach((lesson) => { lesson.status = i === 1 ? 'ready' : 'needs-content'; }));
  assert.deepEqual(visibleCourse(course, false, every).chapters.map((chapter) => chapter.id), ['thcs.c2']);
  assert.deepEqual(visibleCourse(course, false, ['theory']).chapters, []);
});
test('màu chương lặp lại sau năm chương', () => assert.deepEqual([0, 4, 5].map(hueOf), [1, 5, 1]));
test('tên gọi ở lời chào', () => assert.deepEqual(['Nguyễn Hà My', 'Trần Minh An', 'An'].map(shortName), ['Hà My', 'Minh An', 'An']));

test('tiến độ: bài chưa xong đầu tiên là bài đang học, sau đó khóa', () => {
  const course = load('thcs'), ids = lessonsOf(course).map((l) => l.id);
  const progress = progressOf(course, { done: { [ids[0]!]: null, [ids[1]!]: null }, steps: { [ids[2]!]: 0 }, days: [], xp: {}, attempts: {} }, () => [], 'v1', '2026-12-28');
  assert.equal(progress.next?.lessonId, ids[2]);
  assert.deepEqual(ids.slice(0, 4).map((id) => progress.lessons[id]?.status), ['done', 'done', 'current', 'locked']);
});
test('tiến độ: học hết thì không còn bài kế tiếp', () => {
  const course = load('lop5');
  assert.equal(progressOf(course, { done: Object.fromEntries(lessonsOf(course).map((l) => [l.id, null])), steps: {}, days: [], xp: {}, attempts: {} }, () => [], 'v1', '2026-12-28').next, null);
});
