/** Từng bài ghép khối, làm trọn từ khối tới ba sao như học sinh. Cần `npm run build:review` trước. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { Page } from 'playwright-core';
import { before, button, seriousIssues, withStage, leave } from './helpers.ts';
import { robotLab } from './robot-lab.ts';

const { stage, open, checkQuiet } = withStage();
const { openLab, ready, run, foot } = robotLab(stage, open);

interface Block { type: string; fields?: object; inputs?: object }
const num = (NUM: number) => ({ shadow: { type: 'math_number', fields: { NUM } } });
/** Nối các khối thành một chuỗi, khối đầu là khởi động. */
const stack = (blocks: Block[]): object => blocks.reduceRight<object | null>((next, block) => ({ ...block, ...(next && { next: { block: next } }) }), null)!;
const program = (...blocks: Block[]): object => ({ blocks: { languageVersion: 0, blocks: [{ x: 20, y: 20, ...stack([{ type: 'robot_start' }, ...blocks]) }] } });
const move = (DISTANCE: number): Block => ({ type: 'robot_move', inputs: { DISTANCE: num(DISTANCE) } });
const wait = (SECONDS: number): Block => ({ type: 'robot_wait', inputs: { SECONDS: num(SECONDS) } });
const velocity = (FORWARD: number): Block => ({ type: 'robot_velocity', inputs: { FORWARD: num(FORWARD), TURN: num(0) } });
const joint = (type: 'leg_joint' | 'arm_joint', JOINT: string, ANGLE: number): Block => ({ type, fields: { JOINT }, inputs: { ANGLE: num(ANGLE) } });
const lift = (ARM: string, OBJECT: string, DISTANCE: number): Block[] => [{ type: 'arm_move_to_object', fields: { ARM, OBJECT } }, { type: 'arm_close', fields: { ARM } }, { type: 'arm_move_by', fields: { ARM, DIRECTION: 'up' }, inputs: { DISTANCE: num(DISTANCE) } }];
const near = { type: 'logic_compare', fields: { OP: 'LT' }, inputs: { A: { block: { type: 'robot_goal', fields: { WHAT: 'distance' } } }, B: num(30) } };
const WALK = 'lop5.c5.b4', SABOTAGE = 'thcs.c5.b3', PICK = 'lop5.c3.b4', TRAY = 'thcs.c2.b5';

/** Chương trình được ba sao của từng bài, theo lời giải trong SDK. Bài 2.4 của SDK chờ 5 giây thì cách cờ 10,4 cm, chưa đủ sao thứ ba. */
const SOLVED: Record<string, object> = {
  'lop5.c1.b3': program(move(30)),
  'lop5.c1.b4': program({ type: 'arm_wave', fields: { ARM: 'both' } }),
  'lop5.c3.b3': program({ type: 'arm_move_to_point', fields: { ARM: 'left' }, inputs: { X: num(34), Y: num(12), Z: num(15) } }, { type: 'arm_close', fields: { ARM: 'left' } }, { type: 'arm_open', fields: { ARM: 'left' } }, { type: 'arm_home' }),
  [PICK]: program(...lift('left', 'cube', 12)),
  'lop5.c4.b3': program({ type: 'controls_repeat_ext', inputs: { TIMES: num(4), DO: { block: stack([move(50), { type: 'robot_turn', inputs: { ANGLE: num(90) } }]) } } }),
  'lop5.c4.b4': program({ type: 'controls_whileUntil', fields: { MODE: 'UNTIL' }, inputs: { BOOL: { block: near }, DO: { block: move(20) } } }),
  'thcs.c1.b3': program(joint('leg_joint', 'left_hip_pitch', -45), joint('leg_joint', 'left_knee', -80)),
  'thcs.c1.b4': program(joint('arm_joint', 'left_shoulder_roll', -100), { type: 'arm_home' }),
  [TRAY]: program(...lift('both', 'tray', 10), wait(1)),
  'thcs.c3.b3': program(velocity(50), wait(4.9), { type: 'robot_stop' }),
  [SABOTAGE]: program(velocity(50), wait(8), { type: 'robot_stop' }),
};
const openWith = async (id: string, workspace: object, options = {}, theme: 'dark' | 'light' = 'dark'): Promise<Page> => {
  const page = await openLab(id, false, options, theme), user = id.startsWith('lop5') ? 'minhan.5a' : 'hamy.8a';
  await page.evaluate(([key, draft]) => sessionStorage.setItem(key!, draft!), [`mybirobot.nhap.${user}.${id}`, JSON.stringify({ kind: 'lab3d', mode: 'blocks', workspace })]);
  await page.reload();
  await ready(page);
  return page;
};
const threeStars = (page: Page): Promise<void> => page.getByRole('img', { name: '3 trên 3 sao' }).waitFor();

describe('lời giải của từng bài được ba sao', { concurrency: 4 }, () => {
  for (const [id, workspace] of Object.entries(SOLVED)) test(id, async () => {
    const page = await openWith(id, workspace);
    await run(page);
    await threeStars(page).catch(async () => assert.fail(`${id}: ${await foot(page)}`));
    await button(page, 'Nộp bài').click();
    await page.waitForURL('**/ket-qua');
    await page.context().close();
  });
});

describe('làm sai thì báo đúng', { concurrency: 4 }, () => {
  test('nhặt khối vuông: quên kẹp thì vật vẫn nằm trên bàn', async () => {
    const [reach, , up] = lift('left', 'cube', 12), page = await openWith(PICK, program(reach!, up!));
    await run(page);
    assert.match(await foot(page), /Chưa đạt\s+Vật đang ở độ cao \d cm, cần từ 10 cm/);
    assert.equal(await button(page, 'Nộp bài').count(), 0);
    await page.context().close();
  });
  test('nâng khay bằng một tay thì robot từ chối', async () => {
    const page = await openWith(TRAY, program(...lift('left', 'tray', 10)));
    await run(page);
    assert.match(await foot(page), /Khay phải nâng bằng hai tay/);
    await page.context().close();
  });
  test('thiếu khối thì nhắc bằng chữ trên khối, không bằng tên lệnh', async () => {
    const page = await openWith('lop5.c1.b4', program(wait(1)));
    await run(page);
    assert.match(await foot(page), /Bài này cần dùng: "vẫy tay"/);
    await page.context().close();
  });
});

describe('thanh trượt làm khó robot', { concurrency: 3 }, () => {
  test('sàn trơn thì robot ngã, vẫn được sao vì chấm bằng cảnh gốc; sàn thường thì không ngã', async () => {
    const page = await openWith(WALK, program(move(150))), grip = page.getByRole('slider', { name: 'Độ bám của sàn' });
    await run(page);
    assert.match(await foot(page), /Robot không ngã\s+Mọi thứ đang bình thường/);
    await grip.fill('0.1');
    await run(page);
    assert.match(await foot(page), /Robot bị ngã ở giây [\d,]+\s+Vừa thử độ bám của sàn: 0,1\. Kéo nhẹ lại/);
    await threeStars(page);
    await page.getByRole('slider', { name: 'Đeo thêm (kg)' }).fill('8');
    await run(page);
    assert.match(await foot(page), /độ bám của sàn: 0,1; đeo thêm \(kg\): 8\. Đổi nhiều thứ cùng lúc/);
    await button(page, 'Nộp bài').click();
    await page.getByRole('heading', { name: 'Robot đã làm được' }).waitFor();
    await page.context().close();
  });
  test('đang chạy thì khóa thanh trượt, bấm Dừng ngay sau Chạy thì dừng luôn', async () => {
    const page = await openWith(WALK, program(move(300))), grip = page.getByRole('slider', { name: 'Độ bám của sàn' });
    await button(page, '1×').click();
    await button(page, 'Chạy').click();
    await button(page, 'Dừng').waitFor();
    assert.equal(await grip.isDisabled(), true);
    await button(page, 'Dừng').click();
    // Chương trình này dài hơn 12 giây, nên về được trong 5 giây là đã dừng thật.
    await button(page, 'Chạy').waitFor({ timeout: 5000 });
    assert.equal(await grip.isDisabled(), false);
    await page.context().close();
  });
  test('thiếu khối thì chưa có sao dù robot không ngã', async () => {
    const page = await openWith(SABOTAGE, program(wait(1)));
    await page.getByRole('slider', { name: 'Tín hiệu chậm (mili giây)' }).fill('10');
    await run(page);
    assert.match(await foot(page), /Chưa đạt\s+Bài này cần dùng: "đặt vận tốc"/);
    await page.context().close();
  });
  for (const theme of ['dark', 'light'] as const) test(`bố cục năm thanh trượt, nền ${theme}`, async () => {
    const page = await openWith(SABOTAGE, program(velocity(50)), { viewport: { width: 1366, height: 650 } }, theme);
    assert.deepEqual((await seriousIssues(page)).filter((issue) => issue !== 'aria-required-children: g[role="listbox"]' && !issue.startsWith('aria-valid-attr-value: #blockly-')), []);
    assert.ok((await page.locator('.bot-view').boundingBox())!.height >= 180, 'khung 3D còn đủ cao trên laptop màn thấp');
    const last = (await page.getByRole('slider').last().boundingBox())!, end = (await page.locator('.bot-foot').boundingBox())!;
    assert.ok(last.y + last.height <= end.y, 'thanh trượt cuối không bị dải đáy che');
    for (const width of [390, 820, 1280]) { await page.setViewportSize({ width, height: 860 }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `tràn ngang ở ${width} px`); }
    await page.context().close();
  });
});

test('đang ở bài ngay trước bài 3D thì robot được tải trước, vào bài không tải lại', async () => {
  const page = await open('/lo-trinh', 'minhan.5a', 'dark', {}, before('lop5.c1.b3', 0)), loads: string[] = [];
  page.setDefaultTimeout(30_000);
  page.on('request', (request) => { if (/\.(wasm|onnx)$/.test(request.url())) loads.push(request.url()); });
  // Ghi lại lúc màn tải đi hẳn, để so với lúc bắt đầu tải phần 3D.
  await page.evaluate(() => { const watch = new MutationObserver(() => { if (document.querySelector('.entry-room:not([inert])')) { (globalThis as any).openedAt ??= performance.now(); watch.disconnect(); } }); watch.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['inert'] }); });
  await page.getByRole('button', { name: /Khớp là gì\?/ }).click();
  await Promise.all([page.waitForRequest(/\.onnx$/), page.getByRole('link', { name: 'Học lại' }).click()]);
  // Robot gồm bốn tệp nặng: hai tệp wasm và hai mạng của policy.
  for (let i = 0; i < 100 && loads.length < 4; i++) await page.waitForTimeout(100);
  const early = await page.evaluate(() => performance.getEntriesByType('resource').filter(({ name, startTime }) => /lab3d|simulation/.test(name) && startTime < (globalThis as any).openedAt).map(({ name }) => name));
  assert.deepEqual(early, [], 'câu hỏi hiện trọn rồi mới tải phần 3D');
  await leave(page);
  await page.getByRole('link', { name: 'Học tiếp' }).click();
  await ready(page);
  assert.equal(loads.length, 4, 'robot đã nạp sẵn thì không tải lần nữa');
  await page.context().close();
});

for (const [id, name, editorOf] of [['lop5.c4.b2', 'ghép khối', '.blocklyFlyout .blocklyDraggable'], ['thpt.c2.b3', 'viết code', '.cm-content']] as const) test(`bài 3D ${name}: đề bài và khung soạn hiện trọn rồi mới dựng khung 3D và nạp robot`, async () => {
  const page = await open('/lo-trinh', id.startsWith('lop5') ? 'minhan.5a' : 'quanghuy.11b', 'dark', {}, before(id, 0));
  page.setDefaultTimeout(30_000);
  await page.evaluate((editor) => {
    const seen: Record<string, number> = {}, note = (what: string, there: unknown): void => { if (there) seen[what] ??= performance.now(); };
    (globalThis as any).seen = seen;
    const look = (): void => {
      note('mở', document.querySelector('.entry-room:not([inert])'));
      note('đề', document.querySelector('.bot-editor h2'));
      note('khung soạn', document.querySelector(editor));
      note('khung 3D', document.querySelector('.bot-canvas canvas'));
      if (seen['khung 3D'] === undefined) requestAnimationFrame(look);
    };
    look();
  }, editorOf);
  await page.getByRole('link', { name: 'Học tiếp' }).click();
  await ready(page);
  const seen = await page.evaluate(() => ({ ...(globalThis as any).seen, robot: performance.getEntriesByType('resource').find(({ name }) => name.includes('simulation'))!.startTime }) as Record<string, number>);
  for (const first of ['mở', 'đề', 'khung soạn']) for (const later of ['khung 3D', 'robot']) assert.ok(seen[first]! < seen[later]!, `${first} (${seen[first]}) phải trước ${later} (${seen[later]})`);
  await page.context().close();
});

checkQuiet();
