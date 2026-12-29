/** Phòng thực hành 3D: ghép khối lệnh. Cần `npm run build:review` trước. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { Page } from 'playwright-core';
import { button, seriousIssues, withStage } from './helpers.ts';
import { robotLab } from './robot-lab.ts';

const { stage, open, checkQuiet } = withStage();
const { openLab, ready, run, foot } = robotLab(stage, open), FLAG = 'lop5.c4.b2', LOOP = 'thcs.c3.b4';

/** Khối trong khung ghép, không tính khối trong cột khối. */
const CANVAS = '.blocklySvg > .blocklyWorkspace > .blocklyBlockCanvas', PLACED = `${CANVAS} > .blocklyDraggable`;
/** Vừa thả khối thì Blockly còn vẽ lại, chuỗi khối cao hơn thật vì còn bóng của khối. Chờ nó đứng yên năm khung hình rồi mới đo. */
const settled = (page: Page): Promise<unknown> => page.evaluate((placed) => new Promise<void>((resolve) => {
  let last = '', still = 0;
  const look = (): void => {
    const now = [...document.querySelectorAll(placed)].map((block) => { const { x, y, height } = block.getBoundingClientRect(); return [x, y, height].join(); }).join(' ');
    still = now === last && !document.querySelector('.blocklyDragging, .blocklyInsertionMarker') ? still + 1 : 0;
    last = now;
    if (still < 5) requestAnimationFrame(look); else resolve();
  };
  look();
}), PLACED);
/** Kéo một khối từ cột khối, thả ngay dưới chuỗi đang có, hoặc vào chỗ trống nếu chưa có khối nào. */
async function dragBlock(page: Page, type: string): Promise<void> {
  await settled(page);
  const block = (await page.locator(`.blocklyFlyout .blocklyDraggable.${type}`).boundingBox())!, stack = await page.locator(PLACED).count() ? (await page.locator(PLACED).first().boundingBox())! : null;
  const flyout = (await page.locator('.blocklyFlyoutBackground').boundingBox())!, [x, y] = stack ? [stack.x + 4, stack.y + stack.height - 4] : [flyout.x + flyout.width + 40, flyout.y + 40];
  await page.mouse.move(block.x + 12, block.y + 14);
  await page.mouse.down();
  await page.mouse.move(block.x + 60, block.y + 40, { steps: 4 });
  await page.mouse.move(x + 12, y + 14, { steps: 8 });
  // Nhả chuột khi đã thấy bóng khối ở chỗ sẽ dính, như học sinh làm. Blockly cần một khung hình mới tính xong chỗ đó.
  if (stack) await page.locator('.blocklyInsertionMarker').first().waitFor({ state: 'attached' });
  await page.mouse.up();
}
/** Blockly báo tạo khối trước, báo nối khối ở nhịp sau, nên code đổi hai lần liền nhau. Chờ tới khi đúng, quá 3 giây thì so để thấy khác chỗ nào. */
const expectCode = async (page: Page, code: string): Promise<void> => {
  await page.waitForFunction((wanted) => document.querySelector('.bot-generated pre')?.textContent === wanted, code, { timeout: 3000 }).catch(() => undefined);
  assert.equal(await codeOf(page), code);
};
const codeOf = (page: Page): Promise<string> => page.locator('.bot-generated pre').evaluate((pre) => pre.textContent!);

describe('ghép khối', { concurrency: 4 }, () => {
  test('tiếng của khối: kéo thì xẹt theo tay, ghép thì khớp, tách thì bóc, bỏ thùng rác thì vò giấy; đứng tay và mở lại bản nháp thì im', async () => {
    const page = await openLab(FLAG);
    // Nhận ra từng tiếng bằng nốt riêng của nó. Nhát xẹt là tiếng ồn, nên đếm nguồn ồn khi không có nốt nào đi kèm.
    await page.evaluate(() => { const w = window as any; w.notes = []; w.noise = 0; const tone = OscillatorNode.prototype.start, clip = AudioBufferSourceNode.prototype.start; OscillatorNode.prototype.start = function (when) { w.notes.push(Math.round(this.frequency.value)); return tone.call(this, when); }; AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, ...rest: number[]) { w.noise++; return clip.apply(this, rest as [number]); }; });
    const heard = async (): Promise<{ notes: number[]; noise: number }> => { await page.waitForTimeout(250); return page.evaluate(() => { const w = window as any, got = { notes: w.notes as number[], noise: w.noise as number }; w.notes = []; w.noise = 0; return got; }); };
    await dragBlock(page, 'robot_start');
    const dragged = await heard();
    assert.ok(dragged.noise >= 4, 'kéo một đoạn dài thì phải nghe nhiều nhát xẹt');
    assert.deepEqual(dragged.notes, [], 'thả vào chỗ trống thì chưa ghép với gì');
    await dragBlock(page, 'robot_move');
    assert.deepEqual((await heard()).notes, [520, 780], 'ghép vào nhau thì khớp một tiếng');
    await settled(page);
    const child = page.locator(`${CANVAS} .robot_move`).last(), box = (await child.boundingBox())!, grab = [box.x + 10, box.y + 12] as const;
    await page.mouse.move(...grab);
    await page.mouse.down();
    await page.mouse.move(grab[0] + 70, grab[1] + 90, { steps: 8 });
    assert.deepEqual((await heard()).notes, [640], 'gỡ ra thì bóc một tiếng');
    await page.waitForTimeout(300);
    assert.equal((await heard()).noise, 0, 'giữ khối mà đứng tay thì im');
    const bin = (await page.locator('.blocklyTrash').boundingBox())!;
    await page.mouse.move(bin.x + bin.width / 2, bin.y + bin.height / 2, { steps: 8 });
    await page.mouse.up();
    assert.deepEqual((await heard()).notes, [170], 'vào thùng rác thì vò giấy');
    await page.reload(); await ready(page);
    await page.context().close();
  });
  test('bài 1.3: kéo khối bằng chuột, chưa tới thì sửa số, được ba sao, nộp rồi làm lại khối vẫn còn', async () => {
    const page = await openLab(FLAG);
    assert.equal(await button(page, 'Chạy').isDisabled(), true, 'chưa có khối thì chưa chạy được');
    for (const type of ['robot_start', 'robot_move', 'robot_turn', 'robot_move']) await dragBlock(page, type);
    await expectCode(page, 'await robot.start();\nawait robot.moveBy(cm(50));\nawait robot.turnBy(deg(90));\nawait robot.moveBy(cm(50));');
    await run(page);
    assert.match(await foot(page), /Chưa tới\s+Robot dừng cách cờ 67 cm, cần dưới 30 cm/);
    for (const i of [0, 1]) {
      await page.locator(`${CANVAS} .math_number`).nth(i * 2).click(); // ô số thứ hai là góc xoay
      await page.locator('.blocklyHtmlInput').fill('100');
      await page.keyboard.press('Enter');
    }
    assert.match(await foot(page), /Chương trình đã đổi/);
    await run(page);
    await page.getByRole('img', { name: '3 trên 3 sao' }).waitFor();
    await button(page, 'Nộp bài').click();
    await page.getByText('Dùng tối đa 4 khối').waitFor();
    await page.getByText('4 khối', { exact: true }).waitFor();
    await page.getByRole('link', { name: 'Làm lại' }).click();
    await ready(page);
    await page.waitForFunction(() => document.querySelector('.bot-generated pre')?.textContent?.includes('cm(100)'));
    await page.context().close();
  });

  test('ghép khối bằng bàn phím: Tab vào cột khối, Enter để lấy, Enter để đặt', async () => {
    const page = await openLab(FLAG);
    await button(page, 'Đổi sang nền sáng').focus();
    for (const key of ['Tab', 'Enter', 'Enter']) await page.keyboard.press(key);
    await page.waitForFunction(() => document.querySelector('.bot-generated pre')?.textContent?.includes('robot.start()'));
    await page.context().close();
  });

  test('kéo khối bằng cảm ứng trên máy tính bảng', async () => {
    const page = await openLab(FLAG, false, { viewport: { width: 1180, height: 820 }, hasTouch: true }), cdp = await page.context().newCDPSession(page);
    const block = (await page.locator('.blocklyFlyout .blocklyDraggable.robot_start').boundingBox())!, flyout = (await page.locator('.blocklyFlyoutBackground').boundingBox())!;
    const from = { x: block.x + 20, y: block.y + 18 }, to = { x: flyout.x + flyout.width + 90, y: flyout.y + 120 }, STEPS = 12;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
    for (let i = 1; i <= STEPS; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + ((to.x - from.x) * i) / STEPS, y: from.y + ((to.y - from.y) * i) / STEPS }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForFunction(() => document.querySelector('.bot-generated pre')?.textContent === 'await robot.start();');
    await page.context().close();
  });

  test('bài 2.5: khối điều khiển và cảm biến ghép được vòng lặp, chạy đúng cả khi dời cờ', async () => {
    const page = await openLab(LOOP), number = (NUM: number) => ({ shadow: { type: 'math_number', fields: { NUM } } }), goal = (WHAT: string) => ({ block: { type: 'robot_goal', fields: { WHAT } } });
    const compare = (OP: string, what: string, B: number) => ({ block: { type: 'logic_compare', fields: { OP }, inputs: { A: goal(what), B: number(B) } } });
    const velocity = (forward: number, turn: number) => ({ block: { type: 'robot_velocity', inputs: { FORWARD: number(forward), TURN: number(turn) } } });
    const steer = { type: 'controls_ifelse', inputs: { IF0: compare('GT', 'bearing', 10), DO0: velocity(0, 28), ELSE: { block: { type: 'controls_ifelse', inputs: { IF0: compare('LT', 'bearing', -10), DO0: velocity(0, -28), ELSE: velocity(50, 0) } } } }, next: { block: { type: 'robot_wait', inputs: { SECONDS: number(0.1) } } } };
    const loop = { type: 'controls_whileUntil', fields: { MODE: 'WHILE' }, inputs: { BOOL: compare('GT', 'distance', 25), DO: { block: steer } }, next: { block: { type: 'robot_stop' } } };
    await page.evaluate((workspace) => sessionStorage.setItem('mybirobot.nhap.hamy.8a.thcs.c3.b4', JSON.stringify({ kind: 'lab3d', mode: 'blocks', workspace })), { blocks: { languageVersion: 0, blocks: [{ type: 'robot_start', x: 20, y: 20, next: { block: loop } }] } });
    await page.reload();
    await ready(page);
    await run(page);
    await page.getByRole('img', { name: '3 trên 3 sao' }).waitFor();
    await page.context().close();
  });

  test('bản nháp hỏng thì mở khung trống, không hỏng màn', async () => {
    const page = await openLab(FLAG);
    await page.evaluate(() => sessionStorage.setItem('mybirobot.nhap.minhan.5a.lop5.c4.b2', JSON.stringify({ kind: 'lab3d', mode: 'blocks', workspace: { blocks: { languageVersion: 0, blocks: [{ type: 'khong_co' }] } } })));
    await page.reload();
    await ready(page);
    assert.equal(await codeOf(page), '// chưa có khối nào');
    await page.context().close();
  });
});

describe('bố cục và tiếp cận', { concurrency: 2 }, () => {
  for (const theme of ['dark', 'light'] as const) test(`ghép khối, nền ${theme}`, async () => {
    const page = await openLab(LOOP, false, { viewport: { width: 1366, height: 650 } }, theme);
    // Hai lỗi nằm trong mã của Blockly 13.5.1: role của đường nối bên trong khối, và aria-owns trỏ tới mã có ký tự lạ. Đọc và chọn khối vẫn được.
    assert.deepEqual((await seriousIssues(page)).filter((issue) => issue !== 'aria-required-children: g[role="listbox"]' && !issue.startsWith('aria-valid-attr-value: #blockly-')), []);
    const room = await page.evaluate(() => document.querySelector('.bot-blocks')!.getBoundingClientRect().right - document.querySelector('.blocklyFlyoutBackground')!.getBoundingClientRect().right);
    assert.ok(room >= 280, `chỗ ghép khối chỉ còn ${room} px`);
    for (const width of [390, 820, 1280]) { await page.setViewportSize({ width, height: 860 }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `tràn ngang ở ${width} px`); }
    await page.context().close();
  });
});

checkQuiet();
