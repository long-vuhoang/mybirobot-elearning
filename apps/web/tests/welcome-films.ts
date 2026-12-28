/** Quay phim cho slide của từng chương trong phần chào học sinh mới, từ chính bài học. Mỗi chương hai bản, nền tối và nền sáng.
 *  Cần ffmpeg và `npm run build:review` trước. Chạy: node apps/web/tests/welcome-films.ts [mã chương...]. Ra tệp ở apps/web/src/welcome/films. */
import { mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { sliderOf } from 'contracts/slider';
import { film } from './film.ts';
import { arrived, before, button, entered, openStage, pageOf, stepsOf, type Student } from './helpers.ts';

const OUT = join(import.meta.dirname, '../src/welcome/films');
interface Scene { lesson: string; /** Bước của bài lý thuyết có hình kéo được. */ step?: number; area?: string; whole?: boolean; prepare?(page: Page): Promise<void>; act?(page: Page): Promise<void> }

/** Kéo từ chỗ đang đứng tới gần cuối rồi quay về, để phim lặp lại không bị giật. */
const swing = (lesson: string, step: number) => async (page: Page): Promise<void> => {
  const { from, min, max, step: jump } = sliderOf(stepsOf(lesson)[step]!.widget)!, to = max - from > from - min ? from + (max - from) * 0.9 : from - (from - min) * 0.9, slider = page.getByRole('slider');
  for (const [a, b] of [[from, to], [to, from]] as const) {
    for (let i = 0; i <= 32; i++) { const part = i / 32, eased = part * part * (3 - 2 * part); await slider.fill(String(Number((Math.round((a + (b - a) * eased) / jump) * jump).toFixed(4)))); await page.waitForTimeout(40); }
    await page.waitForTimeout(350);
  }
};
const train = async (page: Page): Promise<void> => {
  const card = button(page, 'Hướng lên trên');
  if (await card.count()) await card.click();
  await page.getByRole('button', { name: /^(Huấn luyện|Dạy con lắc)$/ }).click();
  await button(page, 'Huấn luyện lại').waitFor();
};
const lab = (lesson: string, prepare = train): Scene => ({ lesson, area: '.lab-canvas svg', prepare, act: (page) => page.waitForTimeout(4500) });
const number = (NUM: number) => ({ shadow: { type: 'math_number', fields: { NUM } } }), move = { type: 'robot_move', inputs: { DISTANCE: number(100) } };
const TO_FLAG = { kind: 'lab3d', mode: 'blocks', workspace: { blocks: { languageVersion: 0, blocks: [{ type: 'robot_start', x: 20, y: 20, next: { block: { ...move, next: { block: { type: 'robot_turn', inputs: { ANGLE: number(90) }, next: { block: move } } } } } }] } } };
const hide = (page: Page) => page.addStyleTag({ content: '.bot-controls, .bot-clock, .verify-caption { visibility: hidden; }' });
const clock = (page: Page, least: number) => page.waitForFunction((value) => Number.parseFloat(document.querySelector('.bot-clock span:last-child')!.textContent!.replace(',', '.')) > value, least);

const SCENES: Record<string, Scene> = {
  'lop5.c1': { lesson: 'lop5.c1.b2', step: 1 },
  'lop5.c2': { lesson: 'lop5.c2.b1', step: 1 },
  'lop5.c3': { lesson: 'lop5.c3.b2', step: 1 },
  'lop5.c4': {
    lesson: 'lop5.c4.b2', area: '.bot-canvas',
    prepare: async (page) => {
      await page.evaluate((draft) => sessionStorage.setItem('mybirobot.nhap.minhan.5a.lop5.c4.b2', draft), JSON.stringify(TO_FLAG));
      await page.reload();
      await page.waitForFunction(() => { const reset = document.querySelector<HTMLButtonElement>('.bot-controls .quiet'); return reset && !reset.disabled; });
      await button(page, '4×').click();
      await button(page, 'Chạy').click();
      // Robot đứng lên mất vài giây đầu, bỏ qua đoạn đó.
      await clock(page, 3);
      await hide(page);
    },
    act: async (page) => { await button(page, 'Nộp bài').waitFor(); await page.waitForTimeout(500); },
  },
  'lop5.c5': lab('lop5.c5.b3'),
  'thcs.c1': { lesson: 'thcs.c1.b1', step: 1 },
  'thcs.c2': { lesson: 'thcs.c2.b2', step: 1 },
  'thcs.c3': { lesson: 'thcs.c3.b1', step: 1 },
  'thcs.c4': { lesson: 'thcs.c4.b1', step: 1 },
  'thcs.c5': lab('thcs.c5.b2', async (page) => { for (const [name, value] of [['Hướng lên trên', '1'], ['Quay nhanh', '0'], ['Dùng nhiều lực', '0']] as const) await page.getByRole('slider', { name }).fill(value); await train(page); }),
  'thpt.c1': { lesson: 'thpt.c1.b1', step: 1 },
  'thpt.c2': { lesson: 'thpt.c2.b1', step: 1 },
  'thpt.c3': lab('thpt.c3.b3'),
  'thpt.c4': lab('thpt.c4.b4', async (page) => { for (const name of ['Số nơ-ron', 'Số ván tập']) await page.getByRole('slider', { name }).fill('2'); await train(page); }),
  'thpt.c5': {
    lesson: 'thpt.c5.b2', area: '.bot-canvas',
    prepare: async (page) => { await page.locator('.bot-cover').waitFor({ state: 'detached' }); await page.getByRole('button', { name: /^Tín hiệu chậm 30 ms/ }).click(); await clock(page, 2.5); await hide(page); },
    act: (page) => page.waitForTimeout(6500),
  },
};
const STUDENT: Record<string, Student> = { lop5: 'minhan.5a', thcs: 'hamy.8a', thpt: 'quanghuy.11b' };

const wanted = process.argv.slice(2), jobs = (wanted.length ? wanted : Object.keys(SCENES)).flatMap((id) => (['dark', 'light'] as const).map((theme) => ({ id, theme }))), stage = await openStage('dist-duyet');
mkdirSync(OUT, { recursive: true });
/** Cảnh 3D vẽ bằng CPU nên quay ít cảnh cùng lúc, không thì phim bị khựng. */
const crew = async (): Promise<void> => {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const { id, theme } = job, { lesson, step, area = '.player-step > :nth-child(2)', whole = step !== undefined, prepare, act } = SCENES[id]!;
    const page = await pageOf(stage, STUDENT[id.split('.')[0]!]!, theme, { viewport: { width: 1180, height: 760 } }, before(lesson, step ?? 0));
    page.setDefaultTimeout(60_000);
    await page.goto(`${stage.origin}/hoc/${lesson}`);
    await entered(page);
    // Khung 16:10 cao hơn hình, nên câu hỏi và các đáp án lọt vào mép phim.
    if (step !== undefined) { await page.getByRole('slider').waitFor(); await arrived(page); await page.addStyleTag({ content: '.player-step > :first-child, .options, .pad-button, .hint-button { visibility: hidden; }' }); }
    await prepare?.(page);
    const file = join(OUT, `${id}-${theme}.mp4`), shots = await film(page, { area, whole, margin: whole ? 0.1 : 0, act: act ?? swing(lesson, step!), file, width: 640, fps: 20 });
    console.log(`${id} ${theme}: ${shots} khung, ${Math.round(statSync(file).size / 1024)} KB`);
    await page.context().close();
  }
};
await Promise.all([crew(), crew(), crew(), crew()]);
await stage.close();
process.exit(0);
