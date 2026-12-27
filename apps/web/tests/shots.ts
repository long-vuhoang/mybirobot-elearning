/** Chụp các màn của giai đoạn 1, ghép cạnh ảnh mẫu. Chạy: node apps/web/tests/shots.ts [thư mục ra]. */
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { before, openStage, pageOf, type Student } from './helpers.ts';

const REFERENCE = join(import.meta.dirname, '../../../reference/ui/man-hinh'), OUT = process.argv[2] ?? join(import.meta.dirname, '../../../test-results/man-hinh');
const STUDENT: Record<string, Student> = { lop5: 'minhan.5a', thcs: 'hamy.8a', thpt: 'quanghuy.11b' };
const solve = async (page: Page): Promise<void> => {
  await page.getByRole('slider').fill('25');
  await page.getByRole('button', { name: 'Kiểm tra' }).click();
};
const SHOTS: { name: string; path: string; student: Student | null; fullPage?: boolean; learned?: object; act?(page: Page): Promise<void> }[] = [
  ...['trang-chu-thcs-sang', 'trang-chu-thcs-toi', 'trang-chu-lop5-toi', 'trang-chu-thpt-toi'].map((name) => ({ name, path: '/', student: STUDENT[name.split('-')[2]!]!, fullPage: true })),
  ...['lo-trinh-thcs-sang', 'lo-trinh-thcs-toi', 'lo-trinh-lop5-sang', 'lo-trinh-thpt-toi'].map((name) => ({ name, path: '/lo-trinh', student: STUDENT[name.split('-')[2]!]! })),
  { name: 'bai-hoc-thcs-sang', path: '/hoc/thcs.c2.b2', student: 'hamy.8a', act: solve },
  { name: 'bai-hoc-thcs-toi', path: '/hoc/thcs.c2.b2', student: 'hamy.8a' },
  { name: 'bai-hoc-lop5-sang', path: '/hoc/lop5.c2.b2', student: 'minhan.5a', learned: before('lop5.c2.b2', 0) },
  { name: 'bai-hoc-thpt-toi', path: '/hoc/thpt.c1.b1', student: 'quanghuy.11b', learned: before('thpt.c1.b1', 1) },
  ...['tai-khoan-sang', 'tai-khoan-toi'].map((name) => ({ name, path: '/tai-khoan', student: 'hamy.8a' as const, fullPage: true })),
  ...['dang-nhap-sang', 'dang-nhap-toi'].map((name) => ({ name, path: '/dang-nhap', student: null })),
];

mkdirSync(OUT, { recursive: true });
const stage = await openStage('dist-duyet');
await Promise.all(SHOTS.map(async ({ name, path, student, fullPage = false, learned, act }) => {
  const page = await pageOf(stage, student, name.endsWith('sang') ? 'light' : 'dark', {}, learned);
  await page.goto(stage.origin + path);
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  await act?.(page);
  await page.waitForTimeout(400);
  const ours = await page.screenshot({ fullPage, path: join(OUT, `${name}.png`) });
  const pair = await stage.browser.newPage({ viewport: { width: 2580, height: 900 } });
  const images = [readFileSync(join(REFERENCE, `${name}.webp`)), ours].map((data, i) => `<img src="data:image/${i ? 'png' : 'webp'};base64,${data.toString('base64')}" style="width:1280px;vertical-align:top;margin-right:${i ? 0 : 20}px">`);
  await pair.setContent(`<body style="margin:0;background:#c0c;white-space:nowrap">${images.join('')}</body>`);
  await pair.screenshot({ fullPage: true, path: join(OUT, `doi-chieu-${name}.png`) });
  await page.context().close();
  await pair.close();
}));
await stage.close();
console.log(`${SHOTS.length} màn, xem ở ${OUT}`);
process.exit(0);
