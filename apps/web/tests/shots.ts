/** Chụp các màn đã dựng, ghép cạnh ảnh mẫu. Chạy: node apps/web/tests/shots.ts [thư mục ra]. */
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
/** Huấn luyện xong rồi mới chụp. Lớp 5 chọn thẻ như ảnh mẫu. */
const trainLab = async (page: Page): Promise<void> => {
  const card = page.getByRole('button', { name: 'Hướng lên trên' });
  if (await card.count()) await card.click();
  await page.getByRole('button', { name: /^(Huấn luyện|Dạy con lắc)$/ }).click();
  await page.getByRole('button', { name: 'Huấn luyện lại' }).waitFor();
};
const submitTwoStars = async (page: Page): Promise<void> => {
  for (const [name, value] of [['Hướng lên trên', '1'], ['Quay nhanh', '0'], ['Dùng nhiều lực', '0']] as const) await page.getByRole('slider', { name }).fill(value);
  await trainLab(page);
  await page.getByRole('button', { name: 'Nộp bài' }).click();
  await page.waitForURL('**/ket-qua');
};
/** Bài viết code 3D: chạy code cho sẵn như ảnh mẫu. */
const runRobot = async (page: Page): Promise<void> => {
  page.setDefaultTimeout(80_000);
  await page.getByRole('button', { name: '4×' }).click();
  await page.getByRole('button', { name: 'Chạy', exact: true }).click();
  await page.locator('.bot-foot').getByText(/^Robot dừng cách cờ/).waitFor();
  await page.waitForTimeout(1500);
};
const number = (NUM: number) => ({ shadow: { type: 'math_number', fields: { NUM } } }), move = { type: 'robot_move', inputs: { DISTANCE: number(50) } };
/** Bốn khối như ảnh mẫu, đặt sẵn trong bản nháp. */
const FLAG_BLOCKS = { kind: 'lab3d', mode: 'blocks', workspace: { blocks: { languageVersion: 0, blocks: [{ type: 'robot_start', x: 20, y: 20, next: { block: { ...move, next: { block: { type: 'robot_turn', inputs: { ANGLE: number(90) }, next: { block: move } } } } } }] } } };
const runBlocks = async (page: Page): Promise<void> => {
  await page.evaluate((draft) => sessionStorage.setItem('mybirobot.nhap.minhan.5a.lop5.c4.b2', draft), JSON.stringify(FLAG_BLOCKS));
  await page.reload();
  await runRobot(page);
};
const LAB = { lop5: 'lop5.c5.b3', thcs: 'thcs.c5.b2', thpt: 'thpt.c4.b3' } as Record<string, string>;
const SHOTS: { name: string; path: string; student: Student | null; fullPage?: boolean; learned?: object; act?(page: Page): Promise<void> }[] = [
  ...['trang-chu-thcs-sang', 'trang-chu-thcs-toi', 'trang-chu-lop5-toi', 'trang-chu-thpt-toi'].map((name) => ({ name, path: '/', student: STUDENT[name.split('-')[2]!]!, fullPage: true })),
  ...['lo-trinh-thcs-sang', 'lo-trinh-thcs-toi', 'lo-trinh-lop5-sang', 'lo-trinh-thpt-toi'].map((name) => ({ name, path: '/lo-trinh', student: STUDENT[name.split('-')[2]!]! })),
  { name: 'bai-hoc-thcs-sang', path: '/hoc/thcs.c2.b2', student: 'hamy.8a', act: solve },
  { name: 'bai-hoc-thcs-toi', path: '/hoc/thcs.c2.b2', student: 'hamy.8a' },
  { name: 'bai-hoc-lop5-sang', path: '/hoc/lop5.c2.b2', student: 'minhan.5a', learned: before('lop5.c2.b2', 0) },
  { name: 'bai-hoc-thpt-toi', path: '/hoc/thpt.c1.b1', student: 'quanghuy.11b', learned: before('thpt.c1.b1', 1) },
  ...['thuc-hanh-2d-lop5-sang', 'thuc-hanh-2d-thcs-sang', 'thuc-hanh-2d-thcs-toi', 'thuc-hanh-2d-thpt-sang', 'thuc-hanh-2d-thpt-toi'].map((name) => { const level = name.split('-')[3]!; return { name, path: `/hoc/${LAB[level]}`, student: STUDENT[level]!, learned: before(LAB[level]!, 0), act: trainLab }; }),
  ...['thuc-hanh-3d-code-sang', 'thuc-hanh-3d-code-toi'].map((name) => ({ name, path: '/hoc/thpt.c2.b3', student: 'quanghuy.11b' as const, learned: before('thpt.c2.b3', 0), act: runRobot })),
  ...['thuc-hanh-3d-khoi-lenh-sang', 'thuc-hanh-3d-khoi-lenh-toi'].map((name) => ({ name, path: '/hoc/lop5.c4.b2', student: 'minhan.5a' as const, learned: before('lop5.c4.b2', 0), act: runBlocks })),
  ...['ket-qua-sang', 'ket-qua-toi'].map((name) => ({ name, path: `/hoc/${LAB.thcs}`, student: 'hamy.8a' as const, learned: before(LAB.thcs!, 0), act: submitTwoStars })),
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
