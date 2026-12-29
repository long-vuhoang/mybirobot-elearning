import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import type { Course } from 'contracts';
import { VOICES } from '../lang/index.ts';
import { slidesFor } from './slides.ts';
import { LEARNS } from './text.ts';

const HERE = new URL('./films/', import.meta.url), files = readdirSync(HERE).filter((name) => name.endsWith('.mp4')).map((name) => name.replace('.mp4', ''));
const course = (level: string): Course => JSON.parse(readFileSync(new URL(`../../../../content/course.${level}.json`, import.meta.url), 'utf8')) as Course;
const LEVELS = ['lop5', 'thcs', 'thpt'] as const;
const all = LEVELS.flatMap((level) => (['dark', 'light'] as const).map((theme) => slidesFor('Hà My', VOICES[level], course(level).chapters, theme)));

test('mười ba slide: chào bằng tên, đủ năm chương, lắp robot rồi tới Playground ở cuối', () => {
  for (const slides of all) {
    assert.equal(slides.length, 13);
    assert.equal(slides.at(-2)!.id, 'lap-robot');
    assert.deepEqual([slides[0]!.title, slides.at(-1)!.id, slides.filter(({ chapter }) => chapter).map(({ chapter }) => chapter)], ['Chào Hà My!', 'playground', [1, 2, 3, 4, 5]]);
    assert.equal(new Set(slides.map(({ id }) => id)).size, 13);
  }
});
test('phim nào cũng có tệp, tệp nào cũng được dùng, cả bộ dưới 5 MB', () => {
  const used = new Set(all.flat().flatMap(({ clips }) => clips.map(({ film }) => film)));
  assert.deepEqual([...used].sort(), files.sort());
  assert.ok(files.reduce((sum, name) => sum + statSync(new URL(`${name}.mp4`, HERE)).size, 0) < 5_000_000);
});
test('phim không quay từ web này thì phải ghi nguồn; phim của người khác phải có đường dẫn, và ghi nguồn ngay trên slide', () => {
  const { films } = JSON.parse(readFileSync(new URL('sources.json', HERE), 'utf8')) as { films: Record<string, { from: string; url?: string; permission: string }> };
  assert.deepEqual(files.filter((name) => !/^(choi-|lap-|(lop5|thcs|thpt)\.c\d+-(dark|light)$)/.test(name)).sort(), Object.keys(films).sort());
  for (const [name, { from, url, permission }] of Object.entries(films)) {
    if (permission === 'own') continue;
    assert.match(url ?? '', /^https:/, name);
    for (const { source } of all[0]!.filter(({ clips }) => clips.some(({ film }) => film === name))) assert.ok(source?.includes(from), name);
  }
});
test('ít chữ và đúng xưng hô: tiêu đề và câu dưới đều ngắn, THPT là bạn, còn lại là em', () => {
  for (const { title, line = '' } of all.flat()) assert.ok(title.length <= 40 && line.length <= 50, `${title}: ${line}`);
  for (const [i, slides] of all.entries()) assert.doesNotMatch(slides.map(({ title, line }) => `${title} ${line ?? ''}`).join(' '), i < 4 ? /\bBạn có\b|\bBạn cũng\b/ : /\bEm\b/);
  assert.deepEqual(Object.keys(LEARNS).sort(), LEVELS.flatMap((level) => course(level).chapters.map(({ id }) => id)).sort());
});
test('bản phát hành ẩn bớt chương thì phần chào không nhắc tới chương đó', () => {
  const some = slidesFor('An', VOICES.thcs, course('thcs').chapters.slice(0, 3), 'dark');
  assert.deepEqual([some.length, some.filter(({ chapter }) => chapter).length], [11, 3]);
});
