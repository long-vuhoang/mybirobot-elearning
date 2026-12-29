import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Course, Level } from 'contracts';
import { lessonsOf, unlockingOf } from './course.ts';
import { progressOf } from './fake.ts';
import { doneOnTour, openOnTour, TOUR_LESSONS, TOUR_USERS } from './tours.ts';

const courseOf = (level: Level): Course => JSON.parse(readFileSync(new URL(`../../../../content/course.${level}.json`, import.meta.url), 'utf8')) as Course;
for (const { level, username } of TOUR_USERS) for (const pick of [2, 3] as const) test(`${username}: ba bài đúng loại và đã có nội dung, bài cuối chọn ${pick === 2 ? '2D' : '3D'}; xong thì mọi bài và Playground mở`, () => {
  const course = courseOf(level), all = lessonsOf(course), ids = TOUR_LESSONS[level], [theory, code, lab2d, lab3d] = ids, kinds = ids.map((id) => all.find((lesson) => lesson.id === id)!);
  assert.deepEqual(kinds.map(({ kind, status }) => [kind === 'verify' ? 'lab3d' : kind, status]), [['theory', 'ready'], ['lab3d', 'ready'], ['lab2d', 'ready'], ['lab3d', 'ready']]);
  assert.ok(theory.startsWith(`${level}.c1.`));
  const done: Record<string, number | null> = {}, now = () => progressOf(course, { done: doneOnTour(course, done), steps: {}, days: [], attempts: {}, xp: {} }, () => [], '1', '2026-12-29', openOnTour(course, done));
  const steps = [{ opened: [theory], learned: theory }, { opened: [code], learned: code }, { opened: [lab2d, lab3d], learned: ids[pick] }];
  for (const [nth, { opened, learned }] of steps.entries()) {
    const progress = now();
    assert.equal(progress.next?.lessonId, opened[0]);
    assert.deepEqual([Object.keys(progress.lessons).filter((id) => progress.lessons[id]!.status === 'current').sort(), unlockingOf(course, progress)], [opened.sort(), { open: false, done: nth, all: all.length }]);
    done[learned] = nth ? 2 : null;
  }
  const last = now();
  assert.deepEqual([last.next, unlockingOf(course, last).open, last.lessons[ids[pick]]!.stars, last.lessons[pick === 2 ? lab3d : lab2d]!.status], [null, true, 2, 'done']);
});
