/** So kết quả con lắc giữa các trình duyệt với bảng chuẩn ở docs/07.
 *  Cần `npm run build:review` và `npx playwright-core install firefox webkit` trước. Chạy: node apps/web/tests/browsers.ts */
import type { BrowserType, Page } from 'playwright-core';
import { chromium, firefox, webkit } from 'playwright-core';
import { before, openStage, pageOf, type Student } from './helpers.ts';

const CASES: { id: string; student: Student; name: string; set(page: Page): Promise<unknown>; expect: string }[] = [
  ...([['Quay thật nhanh', '0'], ['Nằm yên', '0'], ['Hướng lên trên', '10']] as const).map(([card, wins]) => ({ id: 'lop5.c5.b3', student: 'minhan.5a' as const, name: card, set: (page: Page) => page.getByRole('button', { name: card }).click(), expect: `${wins} lần | ` })),
  ...([[0.2, 0.6, 0, '0 lần | 1,50'], [1, 0, 0, '10 lần | 1,10'], [1, 0.2, 0.1, '8 lần | 0,63']] as const).map(([up, spin, force, expect]) => ({ id: 'thcs.c5.b2', student: 'hamy.8a' as const, name: `${up}; ${spin}; ${force}`, expect,
    set: async (page: Page) => { for (const [name, value] of [['Hướng lên trên', up], ['Quay nhanh', spin], ['Dùng nhiều lực', force]] as const) await page.getByRole('slider', { name }).fill(String(value)); } })),
  { id: 'thpt.c4.b3', student: 'quanghuy.11b', name: 'Hàm mẫu THPT', set: async () => undefined, expect: '8 lần | 0,66' },
];
/** Đọc cả đường cong học: chỉ cần một phép tính lệch ở chữ số cuối là hình này khác. */
const read = (page: Page): Promise<{ shown: string; drawn: string }> => page.evaluate(() => {
  const text = document.querySelector('.lab-trials')!.textContent!;
  return { shown: `${/vững (\d+) lần/.exec(text)?.[1]} lần | ${/bình ([\d,]+)/.exec(text)?.[1] ?? ''}`, drawn: [...document.querySelectorAll('.lab-curve path, .lab-dials path')].map((path) => path.getAttribute('d')).join(' ') };
});

const drawn = new Map<string, string>();
let wrong = 0;
for (const type of [chromium, firefox, webkit] as BrowserType[]) {
  const stage = await openStage('dist-duyet', type).catch((error: Error) => { console.log(`${type.name()}: SAI, không mở được trình duyệt\n${error.message}`); return null; });
  if (!stage) { wrong++; continue; }
  console.log(`${type.name()} ${stage.browser.version()}`);
  await Promise.all(CASES.map(async ({ id, student, name, set, expect }) => {
    const page = await pageOf(stage, student, 'dark', { reducedMotion: 'reduce' }, before(id, 0));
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
  await code.fill(`let state = 'chưa rõ', calls = 0; fetch('${stage.origin}/favicon.svg?lot').then(() => { state = 'lọt'; }, () => { state = 'chặn'; });\nfunction reward() { if (++calls > 200000) throw new Error('mạng ' + state); return 0; }`);
  await page.getByRole('button', { name: 'Huấn luyện' }).click();
  const network = await page.getByText(/Lỗi trong code: mạng/).textContent(), blocked = network!.endsWith('chặn') && !reached.length;
  await code.fill('function reward() { while (true) {} }');
  await page.getByRole('button', { name: 'Huấn luyện' }).click();
  const stopped = await page.getByText('chạy mãi không dừng').waitFor().then(() => true, () => false);
  if (!blocked || !stopped) wrong++;
  console.log(`  ${blocked ? 'đúng' : 'SAI '} gọi mạng bị chặn\n  ${stopped ? 'đúng' : 'SAI '} lặp vô tận bị tắt`);
  await stage.close();
}
console.log(wrong ? `${wrong} chỗ sai` : 'Mọi trình duyệt ra cùng kết quả.');
process.exit(wrong ? 1 : 0);
