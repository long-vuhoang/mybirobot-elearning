import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Course, Level } from 'contracts';
import { lessonsOf, unlockingOf } from './course.ts';
import { progressOf } from './fake.ts';
import { doneOnTour, nextOnTour, TOUR_LESSONS, TOUR_USERS } from './tours.ts';

const courseOf = (level: Level): Course => JSON.parse(readFileSync(new URL(`../../../../content/course.${level}.json`, import.meta.url), 'utf8')) as Course;
for (const { level, username } of TOUR_USERS) test(`${username}: bốn bài đúng loại và đã có nội dung; xong bài nào mở bài ấy, xong hết thì mọi bài và Playground mở`, () => {
  const course = courseOf(level), all = lessonsOf(course), kinds = TOUR_LESSONS[level].map((id) => all.find((lesson) => lesson.id === id)!);
  assert.deepEqual(kinds.map(({ kind, status }) => [kind === 'verify' ? 'lab3d' : kind, status]), [['theory', 'ready'], ['lab3d', 'ready'], ['lab2d', 'ready'], ['lab3d', 'ready']]);
  assert.ok(TOUR_LESSONS[level][0].startsWith(`${level}.c1.`));
  const done: Record<string, number | null> = {}, now = () => { const next = nextOnTour(course, done); return progressOf(course, { done: doneOnTour(course, done), steps: {}, days: [], attempts: {}, xp: {} }, () => [], '1', '2026-12-29', next); };
  for (const [nth, id] of TOUR_LESSONS[level].entries()) {
    const progress = now();
    assert.equal(progress.next?.lessonId, id);
    assert.deepEqual([progress.lessons[id]!.status, unlockingOf(course, progress)], ['current', { open: false, done: nth, all: all.length }]);
    done[id] = nth ? 2 : null;
  }
  const last = now();
  assert.deepEqual([last.next, unlockingOf(course, last).open, last.lessons[TOUR_LESSONS[level][2]]!.stars], [null, true, 2]);
});
