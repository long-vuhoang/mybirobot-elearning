/** Chạy sau `npm run build`. Bản build công khai không được chứa đáp án. */
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { build } from 'vite';
import { findLeaks, solutionLines } from '../../../tools/find-leaks.ts';
import { readPublicContent } from '../../../tools/public-content.ts';

const DISTS = ['dist', 'dist-duyet'].map((dir) => join(import.meta.dirname, '..', dir));
const CONTENT = join(import.meta.dirname, '../../../content');
const temp = mkdtempSync(join(tmpdir(), 'mybirobot-leaks-'));
after(() => rmSync(temp, { recursive: true }));

test('bản build có nội dung công khai theo phiên bản', () => {
  const { version, files } = readPublicContent(CONTENT);
  for (const path of files.keys()) for (const DIST of DISTS) assert.ok(existsSync(join(DIST, 'content', version, path)), path);
});

test('bản build không chứa banks hay lessons/solutions', () => { for (const dist of DISTS) assert.deepEqual(findLeaks(dist, CONTENT), []); });

test('bộ tìm bắt được lời giải dù đã gộp và thu gọn', async () => {
  assert.ok(solutionLines.length > 10);
  const entry = join(import.meta.dirname, '../../../packages/lessons/src/solutions.ts');
  await build({ configFile: false, logLevel: 'silent', build: { outDir: join(temp, 'loi-giai'), lib: { entry, formats: ['es'], fileName: 'a1b2c3' }, minify: 'esbuild' } });
  assert.notDeepEqual(findLeaks(join(temp, 'loi-giai'), CONTENT), []);
});

test('bộ tìm bắt được ngân hàng câu hỏi dù đã đổi tên tệp', () => {
  const content = join(temp, 'content'), dist = join(temp, 'ngan-hang');
  cpSync(CONTENT, content, { recursive: true });
  mkdirSync(join(content, 'banks'), { recursive: true });
  mkdirSync(dist);
  writeFileSync(join(content, 'banks/x.json'), JSON.stringify({ bank: [{ title: 'Câu hỏi "bí mật" số một' }] }));
  writeFileSync(join(dist, 'chunk.js'), 'const q=["Câu hỏi \\"bí mật\\" số một"]');
  assert.equal(findLeaks(dist, content).length, 1);
});

test('bộ tìm bắt được đáp án bài kiểm định: cả lời giải thích, cả riêng vị trí đáp án', () => {
  const dist = join(temp, 'kiem-dinh'), original = readFileSync(join(CONTENT, 'labs/thpt.c5.b2.json'), 'utf8'), { weakest } = JSON.parse(original) as { weakest: Record<string, unknown> };
  mkdirSync(dist);
  for (const leaked of [original, JSON.stringify({ note: weakest.correct }), JSON.stringify({ weakest: { ...weakest, correct: '', wrong: '' } })]) { writeFileSync(join(dist, 'a.json'), leaked); assert.notDeepEqual(findLeaks(dist, CONTENT), [], leaked.slice(0, 80)); }
});
