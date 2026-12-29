/** Quay phim cho slide Playground trong phần chào học sinh mới, từ chính các trò chơi thật. Robot do một người chơi giả lái: đọc chỗ đứng của robot từ mô phỏng rồi bấm phím như học sinh.
 *  Cần ffmpeg, card đồ họa, và `npm run build:review` trước. Chạy: node apps/web/tests/playground-films.ts [tên trò...]. Ra tệp ở apps/web/src/welcome/films. */
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright-core';
import { film } from './film.ts';
import { allDone, button, CHROME, openStage, pageOf } from './helpers.ts';

const OUT = process.env.OUT ?? join(import.meta.dirname, '../src/welcome/films');
const LOOK = { colors: { base: '#2D7DD2', left_hip_yaw: '#FFD93D', right_hip_yaw: '#FFD93D', left_ankle: '#E63946', right_ankle: '#E63946', left_knee: '#F4F5F7', right_knee: '#F4F5F7' }, wear: { horns: 'deer', glasses: 'round' }, stickers: [], strokes: [] };
type Game = 'race' | 'ball' | 'skate';
/** skip: bỏ mấy giây đầu lúc robot còn đứng. */
const CLIPS: Record<Game, { file: string; skip: number; seconds: number }> = { race: { file: 'choi-chay', skip: 1.6, seconds: 5 }, ball: { file: 'choi-bong', skip: 0.8, seconds: 6.5 }, skate: { file: 'choi-patin', skip: 1, seconds: 6.5 } };

/** Nghe lén lời nhắn của mô phỏng để biết robot và bóng ở đâu. */
const listen = (page: Page): Promise<unknown> => page.context().addInitScript(() => {
  const Real = Worker, seen: { bodies: string[]; poses: Float32Array | null } = { bodies: [], poses: null };
  Object.assign(window, { seen });
  window.Worker = class extends Real { constructor(url: string | URL, options?: WorkerOptions) { super(url, options); this.addEventListener('message', ({ data }) => { if (data?.tell === 'ready') seen.bodies = data.bodies; if (data?.tell === 'step') seen.poses = data.poses; }); } };
});
/** Lái tới khi hết ván: nhắm một điểm phía trước rồi giữ phím trái hoặc phải. */
const drive = (page: Page, game: Game): Promise<void> => page.evaluate((id) => {
  const { seen } = window as unknown as { seen: { bodies: string[]; poses: Float32Array | null } }, down: Record<string, boolean> = {};
  const key = (code: string, on: boolean): void => { if (Boolean(down[code]) !== on) { down[code] = on; window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code })); } };
  const gates = [[1.8, 0.35], [3.6, -0.35], [5.4, 0.3], [7.2, -0.35], [9, 0.35], [12, 0]] as const, goal = 3.8;
  setInterval(() => {
    const poses = seen.poses, needle = document.querySelector<HTMLElement>('.pg-meter i');
    if (!poses || !document.querySelector('[data-stage="play"]')) return;
    const at = (body: number): number[] => [...poses.slice(body * 7, body * 7 + 7)], [x, y, , w, a, b, c] = at(0) as [number, number, number, number, number, number, number], yaw = Math.atan2(2 * (w * c + a * b), 1 - 2 * (b * b + c * c));
    let aim: readonly [number, number] = [x + 1.2, 0];
    if (id === 'skate') aim = gates.find(([gate]) => gate > x)!;
    if (id === 'ball') { const [bx, by] = at(seen.bodies.indexOf('ball')) as [number, number], dx = goal - bx, long = Math.hypot(dx, by), back = Math.max(0, Math.min(0.45, bx - x - 0.12)); aim = [Math.max(x + 0.15, bx - (dx / long) * back), by + (by / long) * (back + 0.06)]; }
    const off = Math.atan2(aim[1] - y, Math.max(0.3, aim[0] - x)) - yaw;
    key('ArrowLeft', off > 0.1);
    key('ArrowRight', off < -0.1);
    if (needle) key('ArrowUp', parseFloat(needle.style.left || '0') < (id === 'race' ? 58 : 32));
  }, 40);
}, game);

const wanted = process.argv.slice(2) as Game[], stage = await openStage('dist-duyet');
// Vẽ bằng card đồ họa, nếu không thì phim giật. Quay lần lượt để các trò không giành máy của nhau.
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=vulkan', '--enable-features=Vulkan'] });
for (const game of wanted.length ? wanted : (Object.keys(CLIPS) as Game[])) {
  const { file: name, skip, seconds } = CLIPS[game], page = await pageOf({ ...stage, browser }, 'hamy.8a', 'light', { viewport: { width: 960, height: 600 } }, allDone('hamy.8a'));
  await listen(page);
  await page.goto(stage.origin);
  await page.evaluate((look) => { const key = 'mybirobot.ban-duyet', saved = JSON.parse(localStorage.getItem(key)!); saved.robots = { 'hamy.8a': { biped: look, arms: null } }; localStorage.setItem(key, JSON.stringify(saved)); }, LOOK);
  await page.goto(`${stage.origin}/playground/choi/${game}`);
  const card = await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2')!, info = gl.getExtension('WEBGL_debug_renderer_info'); return info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''; });
  await button(page, 'Bắt đầu').click();
  await page.locator('.pg-play[data-stage="play"]').waitFor();
  await page.addStyleTag({ content: '.pg-play > :not(.pg-canvas) { visibility: hidden; }' });
  await drive(page, game);
  await page.waitForTimeout(skip * 1000);
  const file = join(OUT, `${name}.mp4`), shots = await film(page, { area: '.pg-canvas', act: (one) => one.waitForTimeout(seconds * 1000), file, width: 640, fps: 24 });
  console.log(`${name}: ${shots} khung, ${Math.round(statSync(file).size / 1024)} KB, vẽ bằng ${card}`);
  await page.context().close();
}
await browser.close();
await stage.close();
process.exit(0);
