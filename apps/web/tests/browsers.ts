/** So kết quả con lắc và robot 3D giữa các trình duyệt với kết quả chuẩn.
 *  Cần `npm run build:review` và `npx playwright-core install firefox webkit` trước. Chạy: node apps/web/tests/browsers.ts */
import type { BrowserType, Page } from 'playwright-core';
import { chromium, firefox, webkit } from 'playwright-core';
import { SOLUTIONS } from 'lessons/solutions';
import { before, entered, openStage, pageOf, type Student } from './helpers.ts';

const CASES: { id: string; student: Student; name: string; set(page: Page): Promise<unknown>; expect: string }[] = [
  ...([['Quay thật nhanh', '0'], ['Nằm yên', '0'], ['Hướng lên trên', '10']] as const).map(([card, wins]) => ({ id: 'lop5.c5.b3', student: 'minhan.5a' as const, name: card, set: (page: Page) => page.getByRole('button', { name: card }).click(), expect: `${wins} lần | ` })),
  ...([[0.2, 0.6, 0, '0 lần | 1,93'], [1, 0, 0, '10 lần | 0,92'], [1, 0.2, 0.1, '10 lần | 0,77']] as const).map(([up, spin, force, expect]) => ({ id: 'thcs.c5.b2', student: 'hamy.8a' as const, name: `${up}; ${spin}; ${force}`, expect,
    set: async (page: Page) => { for (const [name, value] of [['Hướng lên trên', up], ['Quay nhanh', spin], ['Dùng nhiều lực', force]] as const) await page.getByRole('slider', { name }).fill(String(value)); } })),
  { id: 'thpt.c4.b3', student: 'quanghuy.11b', name: 'Hàm mẫu THPT', set: async () => undefined, expect: '10 lần | 0,70' },
  { id: 'thpt.c4.b4', student: 'quanghuy.11b', name: 'Con lắc trên xe', set: async (page) => { for (const name of ['Số nơ-ron', 'Số ván tập']) await page.getByRole('slider', { name }).fill('2'); }, expect: '500 lần | 500' },
];
/** Đọc cả đường cong học: chỉ cần một phép tính lệch ở chữ số cuối là hình này khác. */
const read = (page: Page): Promise<{ shown: string; drawn: string }> => page.evaluate(() => {
  const text = document.querySelector('.lab-trials')!.textContent!;
  return { shown: `${/(?:vững|bình) (\d+)(?: lần| trên)/.exec(text)?.[1]} lần | ${/bình ([\d,]+)/.exec(text)?.[1] ?? ''}`, drawn: [...document.querySelectorAll('.lab-curve path, .lab-dials path')].map((path) => path.getAttribute('d')).join(' ') };
});

const drawn = new Map<string, string>();
let wrong = 0;
for (const type of [chromium, firefox, webkit] as BrowserType[]) {
  const stage = await openStage('dist-duyet', type).catch((error: Error) => { console.log(`${type.name()}: SAI, không mở được trình duyệt\n${error.message}`); return null; });
  if (!stage) { wrong++; continue; }
  console.log(`${type.name()} ${stage.browser.version()}`);
  await Promise.all(CASES.map(async ({ id, student, name, set, expect }) => {
    const page = await pageOf(stage, student, 'dark', { reducedMotion: 'reduce' }, before(id, 0));
    page.setDefaultTimeout(40_000);
    await page.goto(`${stage.origin}/hoc/${id}`);
    await set(page);
    await page.getByRole('button', { name: /^(Huấn luyện|Dạy con lắc)$/ }).click();
    await page.getByRole('button', { name: 'Huấn luyện lại' }).waitFor();
    const got = await read(page), same = got.shown === expect && got.drawn === (drawn.get(name) ?? got.drawn);
    if (!drawn.has(name)) drawn.set(name, got.drawn);
    if (!same) wrong++;
    console.log(`  ${same ? 'đúng' : 'SAI '} ${name.padEnd(18)} ${got.shown}${got.shown === expect ? '' : `, cần ${expect}`}`);
    await page.context().close();
  }));
  // Code học sinh: gọi mạng phải bị chặn, lặp vô tận phải bị tắt.
  const page = await pageOf(stage, 'quanghuy.11b', 'dark', {}, before('thpt.c4.b3', 0)), code = page.getByRole('textbox'), reached: string[] = [];
  page.on('response', (response) => { if (response.url().includes('favicon.svg?lot')) reached.push(response.url()); });
  await page.goto(`${stage.origin}/hoc/thpt.c4.b3`);
  await code.fill(`let state = 'chưa rõ', calls = 0; fetch('${stage.origin}/favicon.svg?lot').then(() => { state = 'lọt'; }, () => { state = 'chặn'; });\nfunction reward() { if (++calls > 20000) throw new Error('mạng ' + state); return 0; }`);
  await page.getByRole('button', { name: 'Huấn luyện' }).click();
  const network = await page.getByText(/Lỗi trong code: mạng/).textContent(), blocked = network!.endsWith('chặn') && !reached.length;
  await code.fill('function reward() { while (true) {} }');
  await page.getByRole('button', { name: 'Huấn luyện' }).click();
  const stopped = await page.getByText('chạy mãi không dừng').waitFor().then(() => true, () => false);
  if (!blocked || !stopped) wrong++;
  console.log(`  ${blocked ? 'đúng' : 'SAI '} gọi mạng bị chặn\n  ${stopped ? 'đúng' : 'SAI '} lặp vô tận bị tắt`);
  // Robot 3D: code cho sẵn dừng ở 51 cm, lời giải được ba sao kể cả khi dời cờ và làm chậm tín hiệu.
  const lab = await pageOf(stage, 'quanghuy.11b', 'dark', {}, before('thpt.c2.b3', 0)), start = lab.getByRole('button', { name: 'Chạy', exact: true });
  lab.setDefaultTimeout(40_000);
  await lab.goto(`${stage.origin}/hoc/thpt.c2.b3`);
  await lab.getByRole('button', { name: '4×' }).click();
  await start.click();
  const starter = await lab.getByText(/^Robot dừng cách cờ/).textContent().catch(() => 'không chạy được'), drawnScene = await lab.getByText('Máy này không mở được khung 3D').count() ? 'không có WebGL' : 'có khung 3D';
  await lab.getByRole('textbox').fill(SOLUTIONS['3.4']!);
  await start.click();
  const solved = await lab.getByRole('img', { name: /trên 3 sao/ }).getAttribute('aria-label').catch(() => 'không chạy được'), robot = starter === 'Robot dừng cách cờ 51 cm, cần dưới 25 cm.' && solved === '3 trên 3 sao';
  if (!robot) wrong++;
  console.log(`  ${robot ? 'đúng' : 'SAI '} robot 3D (${drawnScene}): ${starter} Lời giải: ${solved}`);
  // Ghép khối: kéo thật một khối bằng chuột, rồi chạy được.
  const kid = await pageOf(stage, 'minhan.5a', 'dark', {}, before('lop5.c4.b2', 0)), flyout = kid.locator('.blocklyFlyoutBackground');
  await kid.goto(`${stage.origin}/hoc/lop5.c4.b2`);
  // Màn tải còn phủ thì chuột không chạm tới khối.
  await entered(kid);
  const block = (await kid.locator('.blocklyFlyout .blocklyDraggable.robot_start').boundingBox())!, side = (await flyout.boundingBox())!;
  await kid.mouse.move(block.x + 12, block.y + 14);
  await kid.mouse.down();
  await kid.mouse.move(block.x + 60, block.y + 40, { steps: 4 });
  await kid.mouse.move(side.x + side.width + 80, side.y + 90, { steps: 8 });
  await kid.mouse.up();
  await kid.getByRole('button', { name: 'Chạy', exact: true }).click({ timeout: 30_000 }).catch(() => undefined);
  const blocks = await kid.locator('.bot-foot').getByText(/^Robot dừng cách cờ/).waitFor({ timeout: 30_000 }).then(() => true, () => false);
  if (!blocks) wrong++;
  console.log(`  ${blocks ? 'đúng' : 'SAI '} kéo khối rồi chạy`);
  await stage.close();
}
console.log(wrong ? `${wrong} chỗ sai` : 'Mọi trình duyệt ra cùng kết quả.');
process.exit(wrong ? 1 : 0);
