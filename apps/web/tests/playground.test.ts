/** Bộ mô phỏng của Playground trong trình duyệt thật, dưới đúng CSP của web, phải ra cùng kết quả như ở Node.
 *  Đo trên Firefox: BROWSER=firefox node --test apps/web/tests/playground.test.ts */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { runTrial, type Score, seeded, TRIALS } from 'game-sim';
import { openEngine } from 'game-sim/node';
import { type Browser, chromium, firefox } from 'playwright-core';
import { build, type PreviewServer, preview } from 'vite';
import { CHROME } from './helpers.ts';
import type { Measured } from './playground/simulation-trials.ts';

const outDir = mkdtempSync(join(tmpdir(), 'playground-')), root = join(import.meta.dirname, 'playground'), configFile = join(import.meta.dirname, '../vite.config.ts'), inFirefox = process.env.BROWSER === 'firefox';
let server: PreviewServer, browser: Browser;
before(async () => {
  await build({ configFile, root, build: { outDir, emptyOutDir: true }, logLevel: 'silent' });
  server = await preview({ configFile, root, build: { outDir }, preview: { port: 0 }, logLevel: 'silent' });
  browser = await (inFirefox ? firefox.launch() : chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] }));
});
after(async () => { await browser?.close(); await server?.close(); rmSync(outDir, { recursive: true, force: true }); });

test('ba policy chạy trong trình duyệt nhanh hơn thời gian thật, và ra cùng kết quả như ở Node', async () => {
  const page = await browser.newPage(), errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto(server.resolvedUrls!.local[0]!);
  const { readyMs, trials } = await page.evaluate<Measured>('window.measured'), engine = await openEngine(), here: Score[] = [];
  for (const trial of TRIALS) { const player = await engine.play(trial.skill, trial.boxes); here.push(await runTrial(player, trial, seeded(1))); player.dispose(); }
  const slowest = Math.max(...trials.map(({ msPerSecond }) => msPerSecond));
  console.log(`${browser.version()}: sẵn sàng sau ${Math.round(readyMs)} ms, chậm nhất ${slowest.toFixed(1)} ms cho mỗi giây mô phỏng`);
  assert.deepEqual(errors, []);
  // Phần tính điểm dùng Math.hypot và Math.cos, mỗi trình duyệt làm tròn một kiểu ở chữ số thứ 16.
  const rounded = (scores: Score[]): object[] => scores.map((score) => Object.fromEntries(Object.entries(score).map(([key, value]) => [key, typeof value === 'number' ? value.toFixed(9) : value])));
  assert.deepEqual(rounded(trials.map(({ score }) => score)), rounded(here));
  assert.ok(slowest < 500, 'phải còn dư máy để vẽ');
});
