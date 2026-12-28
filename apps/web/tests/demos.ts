/** Quay hình động minh họa cho khung mô tả ở Trang chủ, từ chính bài học trong web. Cần ffmpeg và `npm run build:review` trước.
 *  Chạy: node apps/web/tests/demos.ts [mã bài...]. Ra tệp ở content/demos, rồi thêm "demo": "<tên tệp>" vào bài trong course.<cấp>.json.
 *  Thêm bài: thêm một mục vào DEMOS. Tự làm hình bằng công cụ khác cũng được, miễn tên tệp là mã bài. */
import { mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { film } from './film.ts';
import { arrived, before, button, openStage, pageOf, type Student } from './helpers.ts';

const OUT = join(import.meta.dirname, '../../../content/demos'), WIDTH = 480, FPS = 12;
interface Demo { student: Student; /** Bài 3D cả khung cùng chuyển động, GIF nặng hơn MP4 rất nhiều. */ format: 'gif' | 'mp4'; /** Phần màn được quay. */ area: string; /** Lấy trọn phần đó, thêm nền hai bên cho đủ khuôn 16:10. Không có thì cắt lấy phần giữa. */ whole?: true; /** Làm tới lúc sắp bắt đầu quay. */ prepare(page: Page): Promise<void>; /** Việc diễn ra trong lúc quay. */ act(page: Page): Promise<void> }

const glide = async (page: Page, from: number, to: number, ms: number): Promise<void> => {
  const slider = page.getByRole('slider'), frames = Math.round(ms / 60);
  for (let i = 0; i <= frames; i++) { const part = i / frames, eased = part * part * (3 - 2 * part); await slider.fill(String(Math.round(from + (to - from) * eased))); await page.waitForTimeout(40); }
};
const number = (NUM: number) => ({ shadow: { type: 'math_number', fields: { NUM } } }), move = { type: 'robot_move', inputs: { DISTANCE: number(100) } };
const TO_FLAG = { kind: 'lab3d', mode: 'blocks', workspace: { blocks: { languageVersion: 0, blocks: [{ type: 'robot_start', x: 20, y: 20, next: { block: { ...move, next: { block: { type: 'robot_turn', inputs: { ANGLE: number(90) }, next: { block: move } } } } } }] } } };

const DEMOS: Record<string, Demo> = {
  'thcs.c2.b2': {
    student: 'hamy.8a', format: 'gif', area: '.player-step > :nth-child(2)', whole: true,
    prepare: async (page) => { await page.getByRole('slider').waitFor(); await arrived(page); },
    act: async (page) => { await glide(page, 10, 40, 1500); await page.waitForTimeout(350); await glide(page, 40, 10, 1300); await page.waitForTimeout(250); },
  },
  'lop5.c5.b3': {
    student: 'minhan.5a', format: 'gif', area: '.lab-canvas svg',
    prepare: async (page) => { await button(page, 'Hướng lên trên').click(); await button(page, 'Dạy con lắc').click(); await button(page, 'Huấn luyện lại').waitFor(); },
    act: (page) => page.waitForTimeout(5000),
  },
  'lop5.c4.b2': {
    student: 'minhan.5a', format: 'mp4', area: '.bot-canvas',
    prepare: async (page) => {
      await page.evaluate((draft) => sessionStorage.setItem('mybirobot.nhap.minhan.5a.lop5.c4.b2', draft), JSON.stringify(TO_FLAG));
      await page.reload();
      await page.waitForFunction(() => { const reset = document.querySelector<HTMLButtonElement>('.bot-controls .quiet'); return reset && !reset.disabled; });
      await button(page, '4×').click();
      await button(page, 'Chạy').click();
      // Robot đứng lên mất vài giây đầu, bỏ qua đoạn đó.
      await page.waitForFunction(() => Number.parseFloat(document.querySelector('.bot-clock span:last-child')!.textContent!.replace(',', '.')) > 3);
      await page.addStyleTag({ content: '.bot-controls, .bot-clock { visibility: hidden; }' });
    },
    act: async (page) => { await button(page, 'Nộp bài').waitFor(); await page.waitForTimeout(600); },
  },
};
/** Bài lý thuyết mở ở bước có thanh kéo. */
const STEP: Record<string, number> = { 'thcs.c2.b2': 1 };

const wanted = process.argv.slice(2), ids = wanted.length ? wanted : Object.keys(DEMOS), stage = await openStage('dist-duyet');
mkdirSync(OUT, { recursive: true });
await Promise.all(ids.map(async (id) => {
  const demo = DEMOS[id];
  if (!demo) throw new Error(`Chưa có cách quay bài ${id}. Thêm vào DEMOS.`);
  const page = await pageOf(stage, demo.student, 'light', { viewport: { width: 1180, height: 760 } }, before(id, STEP[id] ?? 0));
  page.setDefaultTimeout(60_000);
  await page.goto(`${stage.origin}/hoc/${id}`);
  await demo.prepare(page);
  const file = join(OUT, `${id}.${demo.format}`), shots = await film(page, { area: demo.area, whole: demo.whole, act: demo.act, file, width: WIDTH, fps: demo.format === 'gif' ? FPS : 24 });
  console.log(`${id}: ${shots} khung, ${Math.round(statSync(file).size / 1024)} KB`);
  await page.context().close();
}));
await stage.close();
process.exit(0);
