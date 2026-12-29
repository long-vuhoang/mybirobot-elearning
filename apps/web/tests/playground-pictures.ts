/** Chụp hình cho các thẻ trò chơi, từ chính trò đó trên bản duyệt: npm run build:review rồi node apps/web/tests/playground-pictures.ts.
 *  Ra PNG ở test-results/playground-hinh. Xem ưng rồi thì chuyển sang WebP rộng 640 px, đặt vào game/play/pictures. */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { allDone, button, openStage, pageOf } from './helpers.ts';

const OUT = join(import.meta.dirname, '../../../test-results/playground-hinh'), WITH_BUTTONS = process.argv.includes('--ca-nut');
const LOOK = { colors: { base: '#2D7DD2', left_hip_yaw: '#FFD93D', right_hip_yaw: '#FFD93D', left_ankle: '#E63946', right_ankle: '#E63946', left_knee: '#F4F5F7', right_knee: '#F4F5F7' }, wear: { horns: 'deer', glasses: 'round' }, stickers: [], strokes: [] };
const reading = (page: Page, least: number): Promise<unknown> => page.waitForFunction((value) => parseFloat(document.querySelector('.pg-now b')!.textContent!.replace(',', '.')) >= value, least, { polling: 20 });
/** Làm gì tới khoảnh khắc đáng chụp. */
const MOMENTS: Record<string, (page: Page) => Promise<unknown>> = {
  race: async (page) => { await page.keyboard.down('Space'); await reading(page, 3.4); },
  hop: async (page) => { await page.waitForFunction(() => parseFloat(document.querySelector<HTMLElement>('.pg-meter i')!.style.left) > 62, undefined, { polling: 20 }); await page.keyboard.press('Space'); await reading(page, 4); },
  gap: async (page) => { await page.getByRole('slider').fill('30'); await page.waitForTimeout(500); await page.keyboard.press('Space'); await page.waitForTimeout(700); },
  slope: async (page) => { await page.getByRole('slider').fill('9'); await page.waitForTimeout(400); await page.keyboard.press('Space'); await page.waitForTimeout(100); await page.keyboard.down('ArrowUp'); await page.waitForTimeout(3300); },
  terrain: async (page) => { await page.keyboard.down('ArrowUp'); await reading(page, 2.6); },
  ball: async (page) => { await page.keyboard.down('ArrowUp'); await reading(page, 1.6); },
  skate: async (page) => { await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(500); await page.keyboard.up('ArrowLeft'); await reading(page, 2.4); },
};
mkdirSync(OUT, { recursive: true });
const stage = await openStage('dist-duyet');
await Promise.all(Object.entries(MOMENTS).map(async ([game, moment]) => {
  const page = await pageOf(stage, 'hamy.8a', 'dark', { viewport: { width: 800, height: 600 } }, allDone('hamy.8a'));
  page.setDefaultTimeout(40_000);
  await page.goto(stage.origin);
  await page.evaluate((look) => { const key = 'mybirobot.ban-duyet', saved = JSON.parse(localStorage.getItem(key)!); saved.robots = { 'hamy.8a': { biped: look, arms: null } }; localStorage.setItem(key, JSON.stringify(saved)); }, LOOK);
  await page.goto(`${stage.origin}/playground/choi/${game}`);
  await button(page, 'Bắt đầu').click();
  await page.locator('.pg-play[data-stage="play"]').waitFor();
  await moment(page);
  await page.screenshot({ path: join(OUT, `${game}.png`), style: WITH_BUTTONS ? '' : '.pg-play > :not(.pg-canvas) { display: none !important; }' });
  await page.context().close();
}));
await stage.close();
