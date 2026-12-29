/** Quay phim cho slide Tự tay lắp robot trong phần chào học sinh mới, từ chính màn lắp ráp: kéo khối, nối mạch, bật thử.
 *  Cần ffmpeg, card đồ họa, và `npm run build:review` trước. Chạy: node apps/web/tests/build-films.ts [lap-vo|lap-mach|lap-bat]. Ra tệp ở apps/web/src/welcome/films. */
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright-core';
import { film } from './film.ts';
import { button, CHROME, openStage, pageOf } from './helpers.ts';

type Point = readonly [number, number];
const OUT = process.env.OUT ?? join(import.meta.dirname, '../src/welcome/films'), LINKS = ['hip_pitch', 'hip_roll', 'hip_yaw', 'knee', 'ankle'], WHOLE = Object.fromEntries(LINKS.map((link) => [link, { slot: `left_${link}`, at: [0, 0, 0] }])), ALL = ['switch', 'buck', 'brain', 'imu', 'can', 'radio'], SHELL = [1880, 860] as const;
const stage = await openStage('dist-duyet');
// Vẽ bằng card đồ họa, nếu không thì phim giật.
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=vulkan', '--enable-features=Vulkan'] });
// Cảnh lắp mạch chỉ có hình phẳng. Quay bằng Vulkan thì phần viền trong suốt bị vẽ chồng nhiều lần thành đen, nên dùng cách vẽ thường.
const flat = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });

const middle = async (page: Page, selector: string, nth = 0): Promise<Point> => { const { x, y, width, height } = (await page.locator(selector).nth(nth).boundingBox())!; return [x + width / 2, y + height / 2]; };
/** Kéo chậm và mượt như tay người. */
async function carry(page: Page, from: Point, to: Point, steps: number): Promise<void> {
  await page.mouse.move(...from);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) { const part = i / steps, eased = part * part * (3 - 2 * part); await page.mouse.move(from[0] + (to[0] - from[0]) * eased, from[1] + (to[1] - from[1]) * eased); await page.waitForTimeout(14); }
  await page.mouse.up();
}
/** Mở màn lắp ráp đang dở tới half. Bề rộng màn chọn sao cho phần được quay vừa khuôn 16:10, khỏi bị cắt. */
async function visit(half: object, width: number, height: number, with3d = true): Promise<Page> {
  const page = await pageOf({ ...stage, browser: with3d ? browser : flat }, 'hamy.8a', 'light', { viewport: { width, height } });
  page.setDefaultTimeout(15_000);
  await page.goto(stage.origin);
  await page.evaluate((saved) => { const key = 'mybirobot.ban-duyet', all = JSON.parse(localStorage.getItem(key)!); all.seen = { 'hamy.8a': ['welcome', 'tour'] }; localStorage.setItem(key, JSON.stringify(all)); localStorage.setItem('mybirobot.lap-robot.hamy.8a', saved); }, JSON.stringify(half));
  await page.goto(`${stage.origin}/playground`);
  return page;
}
/** Chỗ đúng của từng khối trên màn: lắp bằng bàn phím rồi xem điểm ảnh nào vừa đổi. */
async function places(): Promise<Point[]> {
  const page = await visit({ step: 'shell', spots: {}, have: [] }, ...SHELL), found: Point[] = [], item = page.locator('.lap-tray li .lap-item');
  const look = (): Promise<number[]> => page.evaluate(async () => { const from = document.querySelector<HTMLCanvasElement>('.lap-canvas canvas')!, paper = document.createElement('canvas'), pen = paper.getContext('2d')!; paper.width = 160; paper.height = 120; await new Promise(requestAnimationFrame); pen.drawImage(from, 0, 0, 160, 120); return [...pen.getImageData(0, 0, 160, 120).data]; });
  await item.first().waitFor();
  await page.waitForTimeout(300);
  const box = (await page.locator('.lap-canvas').boundingBox())!;
  for (let nth = 0; nth < LINKS.length; nth++) {
    const before = await look();
    await item.nth(nth).focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(120);
    const after = await look(), xs: number[] = [], ys: number[] = [];
    // Chỉ xét phần sáng hơn hẳn hoặc tối hơn hẳn: bóng trên sàn đổi rất ít.
    for (let k = 0; k < after.length; k += 4) if (Math.abs(after[k]! - before[k]!) > 34) { xs.push((k / 4) % 160); ys.push(Math.floor(k / 640)); }
    const mean = (all: number[]): number => all.reduce((sum, one) => sum + one, 0) / all.length;
    found.push([box.x + (mean(xs) / 160) * box.width, box.y + (mean(ys) / 120) * box.height]);
  }
  await page.context().close();
  // Khối bị thân che một phần thì điểm giữa lệch ra ngoài. Thử thả, chưa đúng chỗ thì nhích dần về phía thân.
  const trial = await visit({ step: 'shell', spots: {}, have: [] }, ...SHELL);
  await trial.locator('.lap-tray li .lap-item').first().waitFor();
  for (const [nth, link] of LINKS.entries()) for (let tries = 0; tries < 8; tries++) {
    await carry(trial, await middle(trial, '.lap-tray li .lap-item', nth), found[nth]!, 6);
    const slot = await trial.evaluate((one) => JSON.parse(localStorage.getItem('mybirobot.lap-robot.hamy.8a')!).spots[one]?.slot as string | undefined, link);
    if (slot === `left_${link}`) break;
    if (tries === 7) throw new Error(`Không tìm được chỗ của ${link}`);
    found[nth] = [found[nth]![0] - 9, found[nth]![1]];
  }
  await trial.context().close();
  return found;
}

const SCENES: Record<string, () => Promise<void>> = {
  'lap-vo': async () => {
    const spots = await places(), page = await visit({ step: 'shell', spots: {}, have: [] }, ...SHELL);
    await page.locator('.lap-tray li .lap-item').first().waitFor();
    await page.addStyleTag({ content: '.lap-say, .lap-check { visibility: hidden; }' });
    await page.waitForTimeout(300);
    await record(page, 'lap-vo', '.lap-stage', async () => { for (const [nth, to] of spots.entries()) await carry(page, await middle(page, '.lap-tray li .lap-item', nth), to, 40); await page.waitForTimeout(150); await page.locator('.lap-check button').evaluate((one: HTMLElement) => one.click()); await page.waitForTimeout(3300); });
  },
  'lap-mach': async () => {
    const page = await visit({ step: 'boards', spots: WHOLE, have: [] }, 1440, 760, false);
    await page.locator('.lap-boards button').first().waitFor();
    await page.addStyleTag({ content: '.lap-say, .lap-foot { visibility: hidden; } .lap-place { outline: none !important; }' });
    await page.waitForTimeout(300);
    await record(page, 'lap-mach', '.lap-desk', async () => { for (const id of ALL) { await carry(page, await middle(page, '.lap-boards button'), await middle(page, `[data-place="${id}"]`), 34); await page.waitForTimeout(260); } await page.waitForTimeout(900); });
  },
  'lap-bat': async () => {
    const page = await visit({ step: 'boards', spots: WHOLE, have: ALL }, 1440, 760);
    await button(page, 'Bỏ mạch vào robot').click();
    await page.locator('.lap-flight').waitFor({ state: 'detached' });
    await button(page, 'Pin 36 V').click();
    await page.addStyleTag({ content: '.lap-back, .lap-lights, .confetti { visibility: hidden !important; }' });
    await page.waitForTimeout(700);
    await record(page, 'lap-bat', '.lap-stage', async () => { await page.locator('.lap-switch:enabled').click(); await page.locator('.lap-verdict[data-ending="good"]').waitFor(); await page.keyboard.down('w'); await page.waitForTimeout(2600); });
  },
};
async function record(page: Page, name: string, area: string, act: () => Promise<void>): Promise<void> {
  const file = join(OUT, `${name}.mp4`), shots = await film(page, { area, act, file, width: 640, fps: 24 });
  console.log(`${name}: ${shots} khung, ${Math.round(statSync(file).size / 1024)} KB`);
  await page.context().close();
}

const wanted = process.argv.slice(2);
// Quay lần lượt để các cảnh không giành máy của nhau.
for (const name of wanted.length ? wanted : Object.keys(SCENES)) await SCENES[name]!();
await browser.close();
await flat.close();
await stage.close();
process.exit(0);
