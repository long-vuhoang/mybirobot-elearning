/** Quay phim cho slide Tự tay lắp robot trong phần chào học sinh mới, từ chính màn lắp ráp: kéo khối, nối mạch, bật thử.
 *  Cần ffmpeg, card đồ họa, và `npm run build:review` trước. Chạy: node apps/web/tests/build-films.ts [lap-vo|lap-mach|lap-bat]. Ra tệp ở apps/web/src/welcome/films. */
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright-core';
import { film } from './film.ts';
import { allDone, button, CHROME, openStage, pageOf } from './helpers.ts';

type Point = readonly [number, number];
const OUT = process.env.OUT ?? join(import.meta.dirname, '../src/welcome/films'), LINKS = ['hip_pitch', 'hip_roll', 'hip_yaw', 'knee', 'ankle'], JOINTS = { rs02a: 'hip_pitch', rs02b: 'hip_roll', rs05a: 'hip_yaw', rs00a: 'knee', rs00b: 'ankle' }, WHOLE = Object.fromEntries([...Object.entries(JOINTS), ...LINKS.map((link) => [link, link])].map(([piece, joint]) => [piece, { slot: `left_${joint}`, at: [0, 0, 0] }])), ALL = ['switch', 'buck', 'brain', 'imu', 'can', 'radio'], SHELL = [1880, 860] as const;
/** Lắp từ hông xuống, mỗi khớp động cơ trước rồi tới vỏ. from: ô trong khay. */
const PLAN = Object.entries(JOINTS).flatMap(([motor, joint], i) => [{ joint, from: `.lap-motors [data-kind="${motor.slice(0, 4)}"]`, pieces: Object.keys(JOINTS).filter((one) => one.slice(0, 4) === motor.slice(0, 4)) }, { joint, from: `.lap-tray ul:not(.lap-motors) li:nth-child(${i + 1}) .lap-item`, pieces: [joint] }]);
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
  const page = await pageOf({ ...stage, browser: with3d ? browser : flat }, 'hamy.8a', 'light', { viewport: { width, height } }, allDone('hamy.8a'));
  page.setDefaultTimeout(15_000);
  await page.goto(stage.origin);
  await page.evaluate((saved) => { const key = 'mybirobot.ban-duyet', all = JSON.parse(localStorage.getItem(key)!); all.seen = { 'hamy.8a': ['welcome', 'tour'] }; localStorage.setItem(key, JSON.stringify(all)); localStorage.setItem('mybirobot.lap-robot.hamy.8a', saved); }, JSON.stringify(half));
  await page.goto(`${stage.origin}/playground`);
  return page;
}
/** Chỗ đúng của từng mảnh trên màn: lắp bằng bàn phím, đọc tâm 3D mà màn lắp ráp đã lưu, rồi chiếu qua máy quay ở góc nhìn đầu.
 *  Các số của máy quay chép từ FRONT, TARGET và #fit trong game/build/src/workbench.ts. */
async function places(): Promise<Point[]> {
  const page = await visit({ step: 'shell', spots: {}, have: [] }, ...SHELL), found: Point[] = [];
  await page.locator('.lap-motors .lap-item').first().waitFor();
  const box = (await page.locator('.lap-canvas').boundingBox())!, half = Math.tan((14 * Math.PI) / 180), aspect = box.width / box.height, far = Math.max(0.46 / half, 0.42 / (half * aspect));
  const dot = (a: number[], b: number[]): number => a.reduce((sum, one, k) => sum + one * b[k]!, 0), long = Math.hypot(1, 0.22), back = [Math.cos(-0.62) / long, Math.sin(-0.62) / long, 0.22 / long], side = [-Math.sin(-0.62), Math.cos(-0.62), 0], up = [-back[2]! * side[1]!, back[2]! * side[0]!, back[0]! * side[1]! - back[1]! * side[0]!];
  for (const { from, joint, pieces } of PLAN) {
    await page.locator(from).focus();
    await page.keyboard.press('Enter');
    const at = await page.waitForFunction(([wanted, mine]) => Object.entries(JSON.parse(localStorage.getItem('mybirobot.lap-robot.hamy.8a')!).spots as Record<string, { slot: string | null; at: number[] }>).find(([piece, { slot }]) => mine!.includes(piece) && slot === `left_${wanted}`)?.[1].at, [joint, pieces] as const).then((one) => one.jsonValue() as Promise<number[]>);
    const seen = [at[0]! - back[0]! * far, at[1]! - back[1]! * far, at[2]! - 0.31 - back[2]! * far], deep = -dot(seen, back);
    found.push([box.x + (box.width / 2) * (1 + dot(seen, side) / (deep * half * aspect)), box.y + (box.height / 2) * (1 - dot(seen, up) / (deep * half))]);
  }
  await page.context().close();
  return found;
}

const SCENES: Record<string, () => Promise<void>> = {
  'lap-vo': async () => {
    const spots = await places(), page = await visit({ step: 'shell', spots: {}, have: [] }, ...SHELL);
    await page.locator('.lap-motors .lap-item').first().waitFor();
    await page.addStyleTag({ content: '.lap-say, .lap-check { visibility: hidden; }' });
    await page.waitForTimeout(300);
    await record(page, 'lap-vo', '.lap-stage', async () => { for (const [nth, to] of spots.entries()) await carry(page, await middle(page, PLAN[nth]!.from), to, 27); await page.waitForTimeout(150); await page.locator('.lap-check button').evaluate((one: HTMLElement) => one.click()); await page.locator('.lap-card .button.primary').waitFor(); await page.waitForTimeout(900); });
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
