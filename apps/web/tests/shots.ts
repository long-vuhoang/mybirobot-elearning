/** Chụp các màn đã dựng, ghép cạnh ảnh mẫu. Chạy: node apps/web/tests/shots.ts [thư mục ra]. */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { arrived, before, button, openStage, pageOf, type Student } from './helpers.ts';

const REFERENCE = join(import.meta.dirname, '../../../reference/ui/man-hinh'), OUT = process.argv[2] ?? join(import.meta.dirname, '../../../test-results/man-hinh');
const STUDENT: Record<string, Student> = { lop5: 'minhan.5a', thcs: 'hamy.8a', thpt: 'quanghuy.11b' };
const solve = async (page: Page): Promise<void> => {
  await page.getByRole('slider').fill('25');
  await page.getByRole('button', { name: 'Kiểm tra' }).click();
};
/** Huấn luyện xong rồi mới chụp. Lớp 5 chọn thẻ như ảnh mẫu. */
const trainLab = async (page: Page): Promise<void> => {
  page.setDefaultTimeout(40_000);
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
const trainCart = async (page: Page): Promise<void> => {
  for (const name of ['Số nơ-ron', 'Số ván tập']) await page.getByRole('slider', { name }).fill('2');
  await trainLab(page);
};
/** Giữa lúc huấn luyện: đang phát một lần chơi thử, đường cong mới được một nửa. */
const midTraining = async (page: Page): Promise<void> => { await page.getByRole('button', { name: 'Huấn luyện' }).click(); await page.waitForTimeout(5400); };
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
/** Các bài chưa có ảnh mẫu, chụp một mình để gửi duyệt: robot tay và thanh trượt làm khó robot. */
const stackOf = (...blocks: object[]): object => blocks.reduceRight<object | null>((next, block) => ({ ...block, ...(next && { next: { block: next } }) }), null)!;
const PICK = stackOf({ type: 'robot_start', x: 20, y: 20 }, { type: 'arm_move_to_object', fields: { ARM: 'left', OBJECT: 'cube' } }, { type: 'arm_close', fields: { ARM: 'left' } }, { type: 'arm_move_by', fields: { ARM: 'left', DIRECTION: 'up' }, inputs: { DISTANCE: number(12) } });
const TRAY = stackOf({ type: 'robot_start', x: 20, y: 20 }, { type: 'arm_move_to_object', fields: { ARM: 'both', OBJECT: 'tray' } }, { type: 'arm_close', fields: { ARM: 'both' } }, { type: 'arm_move_by', fields: { ARM: 'both', DIRECTION: 'up' }, inputs: { DISTANCE: number(10) } });
const WALK = stackOf({ type: 'robot_start', x: 20, y: 20 }, { type: 'robot_move', inputs: { DISTANCE: number(150) } });
const BREAK = stackOf({ type: 'robot_start', x: 20, y: 20 }, { type: 'robot_velocity', inputs: { FORWARD: number(50), TURN: number(0) } }, { type: 'robot_wait', inputs: { SECONDS: number(8) } }, { type: 'robot_stop' });
const runNew = (student: Student, id: string, blocks: object, slider?: string) => async (page: Page): Promise<void> => {
  page.setDefaultTimeout(80_000);
  await page.evaluate(([key, draft]) => sessionStorage.setItem(key!, draft!), [`mybirobot.nhap.${student}.${id}`, JSON.stringify({ kind: 'lab3d', mode: 'blocks', workspace: { blocks: { languageVersion: 0, blocks: [blocks] } } })]);
  await page.reload();
  if (slider) await page.getByRole('slider', { name: slider }).fill('0.1');
  await page.getByRole('button', { name: '4×' }).click();
  await page.getByRole('button', { name: 'Chạy', exact: true }).click();
  await page.locator('.bot-foot').getByRole('button', { name: 'Nộp bài' }).waitFor();
  await page.waitForTimeout(2500);
};
/** Trả lời các câu ôn bằng lựa chọn đầu tiên. upTo: dừng khi câu này đã có phản hồi. Không có thì nộp luôn để tới màn điểm. */
const review = (upTo?: number) => async (page: Page): Promise<void> => {
  for (let no = 1; no <= 8; no++) {
    await page.getByText(`câu ${no} trên 8`).waitFor();
    await arrived(page);
    if (await page.locator('.choice').count()) await page.locator('.choice').first().click(); else { await page.getByRole('slider').focus(); for (const key of ['ArrowLeft', 'ArrowRight']) await page.keyboard.press(key); }
    await button(page, 'Kiểm tra').click();
    await page.locator('.feedback').waitFor();
    if (no === upTo) return;
    await page.locator('.feedback .button').click();
  }
  await page.waitForURL('**/ket-qua');
};
/** Màn Kiểm định: xem ô 30 ms rồi đi tới câu step. Bước 4 là nộp bài. */
const verify = (step: number) => async (page: Page): Promise<void> => {
  page.setDefaultTimeout(60_000);
  await page.locator('.bot-cover').waitFor({ state: 'detached' });
  await page.getByRole('button', { name: /^Tín hiệu chậm 30 ms/ }).click();
  await button(page, 'Tín hiệu chậm').click();
  if (step > 1) await button(page, 'Câu tiếp theo').click();
  if (step > 1) for (const [row, level] of [['Độ bám của sàn', '0,1'], ['Tín hiệu chậm', '30 ms'], ['Độ cứng khớp', '60%'], ['Đeo thêm', '8 kg']] as const) await page.getByLabel(`${row}: ngã từ mức`).selectOption({ label: level });
  if (step > 2) { await button(page, 'Câu tiếp theo').click(); await page.getByRole('textbox').fill('Policy yếu nhất khi tín hiệu chậm: chậm 20 ms còn đi được 9 trên 10 lần, tới 30 ms thì ngã cả 10 lần.'); }
  if (step > 3) { await button(page, 'Nộp bài').click(); await page.waitForURL('**/ket-qua'); return; }
  await page.waitForTimeout(8500);
};
const LAB = { lop5: 'lop5.c5.b3', thcs: 'thcs.c5.b2', thpt: 'thpt.c4.b3' } as Record<string, string>;
const SHOTS: { name: string; path: string; student: Student | null; fullPage?: boolean; size?: { width: number; height: number }; learned?: object; act?(page: Page): Promise<void> }[] = [
  ...['trang-chu-thcs-sang', 'trang-chu-thcs-toi', 'trang-chu-lop5-toi', 'trang-chu-thpt-toi'].map((name) => ({ name, path: '/', student: STUDENT[name.split('-')[2]!]!, fullPage: true })),
  ...['lo-trinh-thcs-sang', 'lo-trinh-thcs-toi', 'lo-trinh-lop5-sang', 'lo-trinh-thpt-toi'].map((name) => ({ name, path: '/lo-trinh', student: STUDENT[name.split('-')[2]!]! })),
  { name: 'bai-hoc-thcs-sang', path: '/hoc/thcs.c2.b2', student: 'hamy.8a', act: solve },
  { name: 'bai-hoc-thcs-toi', path: '/hoc/thcs.c2.b2', student: 'hamy.8a' },
  { name: 'bai-hoc-lop5-sang', path: '/hoc/lop5.c2.b2', student: 'minhan.5a', learned: before('lop5.c2.b2', 0) },
  { name: 'bai-hoc-thpt-toi', path: '/hoc/thpt.c1.b1', student: 'quanghuy.11b', learned: before('thpt.c1.b1', 1) },
  ...['thuc-hanh-2d-lop5-sang', 'thuc-hanh-2d-thcs-sang', 'thuc-hanh-2d-thcs-toi', 'thuc-hanh-2d-thpt-sang', 'thuc-hanh-2d-thpt-toi'].map((name) => { const level = name.split('-')[3]!; return { name, path: `/hoc/${LAB[level]}`, student: STUDENT[level]!, learned: before(LAB[level]!, 0), act: trainLab }; }),
  ...['thuc-hanh-3d-code-sang', 'thuc-hanh-3d-code-toi'].map((name) => ({ name, path: '/hoc/thpt.c2.b3', student: 'quanghuy.11b' as const, learned: before('thpt.c2.b3', 0), act: runRobot })),
  ...['thuc-hanh-3d-khoi-lenh-sang', 'thuc-hanh-3d-khoi-lenh-toi'].map((name) => ({ name, path: '/hoc/lop5.c4.b2', student: 'minhan.5a' as const, learned: before('lop5.c4.b2', 0), act: runBlocks })),
  ...['sang', 'toi'].flatMap((theme) => [
    { name: `robot-tay-nhat-khoi-${theme}`, path: '/hoc/lop5.c3.b4', student: 'minhan.5a' as const, learned: before('lop5.c3.b4', 0), act: runNew('minhan.5a', 'lop5.c3.b4', PICK) },
    { name: `robot-tay-nang-khay-${theme}`, path: '/hoc/thcs.c2.b5', student: 'hamy.8a' as const, learned: before('thcs.c2.b5', 0), act: runNew('hamy.8a', 'thcs.c2.b5', TRAY) },
    { name: `lam-kho-lop5-${theme}`, path: '/hoc/lop5.c5.b4', student: 'minhan.5a' as const, learned: before('lop5.c5.b4', 0), act: runNew('minhan.5a', 'lop5.c5.b4', WALK, 'Độ bám của sàn') },
    { name: `lam-kho-thcs-${theme}`, path: '/hoc/thcs.c5.b3', student: 'hamy.8a' as const, learned: before('thcs.c5.b3', 0), act: runNew('hamy.8a', 'thcs.c5.b3', BREAK, 'Ma sát sàn') },
  ]),
  { name: 'lam-kho-laptop-thap-toi', path: '/hoc/thcs.c5.b3', student: 'hamy.8a', size: { width: 1366, height: 650 }, learned: before('thcs.c5.b3', 0), act: runNew('hamy.8a', 'thcs.c5.b3', BREAK, 'Ma sát sàn') },
  { name: 'lam-kho-dien-thoai-sang', path: '/hoc/thcs.c5.b3', student: 'hamy.8a', size: { width: 390, height: 844 }, fullPage: true, learned: before('thcs.c5.b3', 0), act: runNew('hamy.8a', 'thcs.c5.b3', BREAK, 'Ma sát sàn') },
  ...['sang', 'toi'].flatMap((theme) => [
    { name: `con-lac-tren-xe-${theme}`, path: '/hoc/thpt.c4.b4', student: 'quanghuy.11b' as const, learned: before('thpt.c4.b4', 0), act: trainCart },
    { name: `con-lac-dang-hoc-${theme}`, path: '/hoc/thpt.c4.b3', student: 'quanghuy.11b' as const, learned: before('thpt.c4.b3', 0), act: midTraining },
  ]),
  { name: 'con-lac-tren-xe-laptop-thap-sang', path: '/hoc/thpt.c4.b4', student: 'quanghuy.11b', size: { width: 1366, height: 650 }, learned: before('thpt.c4.b4', 0), act: trainCart },
  ...['ket-qua-sang', 'ket-qua-toi'].map((name) => ({ name, path: `/hoc/${LAB.thcs}`, student: 'hamy.8a' as const, learned: before(LAB.thcs!, 0), act: submitTwoStars })),
  ...['on-chuong-sang', 'on-chuong-toi'].map((name) => ({ name, path: '/hoc/thcs.c2.b6', student: 'hamy.8a' as const, learned: before('thcs.c2.b6', 0), act: review(3) })),
  ...['diem-chuong-sang', 'diem-chuong-toi'].map((name) => ({ name, path: '/hoc/thcs.c2.b6', student: 'hamy.8a' as const, learned: before('thcs.c2.b6', 0), act: review() })),
  { name: 'diem-chuong-lop5-sang', path: '/hoc/lop5.c1.b5', student: 'minhan.5a', learned: before('lop5.c1.b5', 0), act: review() },
  ...([['kiem-dinh-policy-toi', 1], ['kiem-dinh-policy-sang', 1], ['kiem-dinh-cau-2-sang', 2], ['kiem-dinh-cau-3-toi', 3], ['kiem-dinh-ket-qua-sang', 4]] as const).map(([name, step]) => ({ name, path: '/hoc/thpt.c5.b2', student: 'quanghuy.11b' as const, learned: before('thpt.c5.b2', 0), act: verify(step) })),
  { name: 'kiem-dinh-cau-2-laptop-thap-toi', path: '/hoc/thpt.c5.b2', student: 'quanghuy.11b', size: { width: 1366, height: 650 }, learned: before('thpt.c5.b2', 0), act: verify(2) },
  { name: 'kiem-dinh-cau-2-dien-thoai-sang', path: '/hoc/thpt.c5.b2', student: 'quanghuy.11b', size: { width: 390, height: 844 }, fullPage: true, learned: before('thpt.c5.b2', 0), act: verify(2) },
  ...['tai-khoan-sang', 'tai-khoan-toi'].map((name) => ({ name, path: '/tai-khoan', student: 'hamy.8a' as const, fullPage: true })),
  ...['dang-nhap-sang', 'dang-nhap-toi'].map((name) => ({ name, path: '/dang-nhap', student: null })),
];

mkdirSync(OUT, { recursive: true });
const stage = await openStage('dist-duyet');
await Promise.all(SHOTS.map(async ({ name, path, student, fullPage = false, size, learned, act }) => {
  const page = await pageOf(stage, student, name.endsWith('sang') ? 'light' : 'dark', size ? { viewport: size } : {}, learned);
  await page.goto(stage.origin + path);
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  await act?.(page);
  await page.waitForTimeout(400);
  const ours = await page.screenshot({ fullPage, path: join(OUT, `${name}.png`) });
  if (!existsSync(join(REFERENCE, `${name}.webp`))) return page.context().close();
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
