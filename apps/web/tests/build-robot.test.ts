/** Tự tay lắp robot trên bản duyệt: vẽ 3D thật, mô phỏng thật. Luật lắp thử riêng ở game/build/src. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { BrowserContextOptions, Locator, Page } from 'playwright-core';
import { allDone, button, seriousIssues, withStage } from './helpers.ts';

const { open, checkQuiet } = withStage();
const SMALL = { width: 1000, height: 640 }, LINKS = ['hip_pitch', 'hip_roll', 'hip_yaw', 'knee', 'ankle'], JOINTS: Record<string, string> = { rs02a: 'hip_pitch', rs02b: 'hip_roll', rs05a: 'hip_yaw', rs00a: 'knee', rs00b: 'ankle' }, at = (joint: string) => ({ slot: `left_${joint}`, at: [0, 0, 0] }), MOTORS = Object.fromEntries(Object.entries(JOINTS).map(([piece, joint]) => [piece, at(joint)])), WHOLE = { ...MOTORS, ...Object.fromEntries(LINKS.map((link) => [link, at(link)])) }, SHELL = { step: 'shell', spots: {}, have: [] as string[] }, ALL = ['switch', 'buck', 'brain', 'imu', 'can', 'radio'];
/** Học sinh chưa lắp xong, đang lắp dở tới saved. Trả về ngay, màn chờ có thể còn phủ bên trên. */
async function enter(saved: object = SHELL, theme: 'dark' | 'light' = 'dark', options: BrowserContextOptions = {}, path = '/playground', student: 'hamy.8a' | 'minhan.5a' = 'hamy.8a', large = false): Promise<Page> {
  const page = await open('/tai-khoan', student, theme, { viewport: SMALL, reducedMotion: 'reduce', ...options }, allDone(student));
  page.setDefaultTimeout(40_000);
  await page.evaluate(([who, half, big]) => { const key = 'mybirobot.ban-duyet', all = JSON.parse(localStorage.getItem(key)!); all.seen = { [who]: ['welcome', 'tour', 'playground'] }; if (big) all.settings[who].textSize = 'large'; localStorage.setItem(key, JSON.stringify(all)); localStorage.setItem(`mybirobot.lap-robot.${who}`, JSON.stringify(half)); }, [student, saved, large] as const);
  await page.goto(new URL(path, page.url()).href);
  return page;
}
/** Như trên, và chờ màn chờ rút hết. Khay hiện ra trước lúc đó, kéo ngay thì con trỏ nhấn trúng màn chờ. */
async function visit(...how: Parameters<typeof enter>): Promise<Page> {
  const page = await enter(...how);
  await page.locator('.lap').waitFor();
  await page.locator('.walk').waitFor({ state: 'detached' });
  return page;
}
const item = (page: Page, nth: number): Locator => page.locator('.lap-tray ul:not(.lap-motors) .lap-item').nth(nth), motor = (page: Page, kind: string): Locator => page.locator(`.lap-motors [data-kind="${kind}"]`);
const say = (page: Page, text: string): Promise<void> => page.locator('.lap-say').getByText(text).waitFor();
const tray = (page: Page, name: string): Locator => page.locator('.lap-boards').getByRole('button', { name, exact: true });
const middle = async (one: Locator): Promise<[number, number]> => { const { x, y, width, height } = (await one.boundingBox())!; return [x + width / 2, y + height / 2]; };
async function carry(page: Page, from: Locator, to: Locator): Promise<void> { const [x0, y0] = await middle(from), [x1, y1] = await middle(to); await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move((x0 + x1) / 2, (y0 + y1) / 2, { steps: 4 }); await page.mouse.move(x1, y1, { steps: 4 }); await page.mouse.up(); }
const place = (page: Page, id: string): Locator => page.locator(`[data-place="${id}"]`);
/** Chọn pin rồi gạt công tắc. Hỏng thì có bảng lỗi giữa màn, đọc mã rồi đóng lại. */
const powerOn = async (page: Page, volts: number, ending: string, code?: string): Promise<void> => { await button(page, `Pin ${volts} V`).click(); await page.locator('.lap-switch:enabled').click(); await page.locator(`.lap-verdict[data-ending="${ending}"]`).waitFor(); if (code) await page.locator('dialog .lap-code').getByText(`Lỗi ${code}`).waitFor(); };

describe('lắp robot', { concurrency: 4 }, () => {
  test('chưa lắp xong thì mọi địa chỉ trong Playground đều ra xưởng; Thoát thì về Trang chủ', async () => {
    const page = await visit();
    for (const path of ['/playground/choi/race', '/playground/trang-tri', '/playground/xep-hang/hop']) { await page.goto(new URL(path, page.url()).href); await page.getByRole('heading', { name: 'Tự tay lắp robot' }).waitFor(); assert.equal(await page.locator('.pg-play, .deco').count(), 0, path); }
    await button(page, 'Thoát').click();
    await page.locator('.deck').waitFor();
    await page.context().close();
  });
  test('lắp vỏ: thả đâu cũng được, kể cả sai; chưa đủ khối thì chưa kiểm tra được; kiểm tra sai thì chặn và nói khối nào; tải lại vẫn còn', async () => {
    const page = await visit({ ...SHELL, spots: MOTORS }), out = page.locator('.lap-tray ul:not(.lap-motors) .lap-item[data-out]'), check = button(page, 'Kiểm tra');
    await item(page, 0).waitFor();
    assert.ok(await page.locator('.lap-tray').evaluate((tray) => tray.scrollHeight <= tray.clientHeight), 'màn thấp mà khay phải cuộn thì không kéo được khối dưới cùng');
    const stage = (await page.locator('.lap-canvas').boundingBox())!, carryTo = async (nth: number, x: number, y: number): Promise<void> => { const [x0, y0] = await middle(item(page, nth)); await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move(stage.x + stage.width * x, stage.y + stage.height * y, { steps: 4 }); await page.mouse.up(); };
    await carryTo(3, 0.9, 0.2);
    await say(page, 'Cẳng chân chưa chạm vào chỗ gắn nào');
    // Nắm thẳng vào khối trong khung rồi kéo ra ngoài thì khối về khay.
    await page.mouse.move(stage.x + stage.width * 0.9, stage.y + stage.height * 0.2);
    await page.mouse.down();
    await page.mouse.move(...await middle(item(page, 4)), { steps: 4 });
    await page.mouse.up();
    await say(page, 'Cẳng chân đã về khay');
    assert.equal(await out.count(), 0);
    // Bàn phím: mỗi lần Enter là sang chỗ gắn còn trống kế tiếp. Lắp ngược thứ tự thì sai hết trừ khối giữa.
    for (const nth of [4, 3, 2, 1, 0]) { assert.equal(await check.isDisabled(), true); await item(page, nth).focus(); await page.keyboard.press('Enter'); await item(page, nth).and(page.locator('[data-out]')).waitFor(); }
    await check.click();
    await page.getByRole('dialog', { name: 'Còn 4 mảnh chưa đúng' }).getByText('Khối này là phần duy nhất chạm đất.').waitFor();
    assert.equal(await page.locator('.lap-mistakes li').count(), 4);
    await button(page, 'Xem lại robot').click();
    assert.equal(await button(page, 'Sang lắp mạch').count(), 0, 'sai thì chưa được đi tiếp');
    await page.reload();
    await item(page, 0).waitFor();
    assert.equal(await out.count(), 5);
    await page.context().close();
  });
  test('kéo khối xuống mép dưới khung thì nó nằm trên sàn chứ không chui qua; dữ liệu cũ nằm dưới sàn hay ngoài khung cũng được đưa về', async () => {
    const page = await visit(), spots = (): Promise<Record<string, { slot: string | null; at: number[] }>> => page.evaluate(() => JSON.parse(localStorage.getItem('mybirobot.lap-robot.hamy.8a')!).spots), names = LINKS;
    await item(page, 0).waitFor();
    const stage = (await page.locator('.lap-canvas').boundingBox())!;
    // Tâm mỗi khối phải cao hơn sàn ít nhất chừng này, mét, vì phần dưới tâm còn dài hơn thế.
    const half: Record<string, number> = { hip_pitch: 0.04, hip_roll: 0.045, hip_yaw: 0.08, knee: 0.1, ankle: 0.035 };
    for (const [nth, x] of [[4, 0.1], [3, 0.35], [2, 0.6], [1, 0.8], [0, 0.95]] as const) {
      const [x0, y0] = await middle(item(page, nth)), link = names[nth]!;
      await page.mouse.move(x0, y0);
      await page.mouse.down();
      await page.mouse.move(stage.x + stage.width * x, stage.y + stage.height * 0.97, { steps: 5 });
      await page.mouse.up();
      await page.waitForFunction((one) => JSON.parse(localStorage.getItem('mybirobot.lap-robot.hamy.8a')!).spots[one], link);
      const { slot, at } = (await spots())[link]!;
      assert.equal(slot, null);
      assert.ok(at[2]! >= half[link]!, `${link} xuống tới ${at[2]}`);
    }
    // Con trỏ ra sát mép thì khối dừng trong lề nên vẫn thấy trọn. Nắm lại chỗ đó, kéo về khay.
    await page.mouse.move(stage.x + stage.width * 0.35, stage.y + stage.height * 0.8);
    await page.mouse.down();
    await page.mouse.move(...await middle(item(page, 3)), { steps: 5 });
    await page.mouse.up();
    await say(page, 'Cẳng chân đã về khay');
    const seen = async (): Promise<string> => (await page.locator('.lap-canvas canvas').screenshot({ style: '.lap-say, .lap-check { visibility: hidden !important; }' })).toString('base64');
    await page.evaluate((links) => localStorage.setItem('mybirobot.lap-robot.hamy.8a', JSON.stringify({ step: 'shell', have: [], spots: { [links[3]!]: { slot: null, at: [1.6, -1.9, -1.2] } } })), LINKS);
    await page.reload();
    await item(page, 0).waitFor();
    const lost = await seen();
    await item(page, 3).focus();
    for (let i = 0; i < 11; i++) await page.keyboard.press('Enter');
    await say(page, 'Cẳng chân đã về khay');
    assert.notEqual(await seen(), lost, 'khối ở ngoài khung từ lần trước phải hiện ra được');
    await page.context().close();
  });
  test('lắp vỏ đúng: chân phải tự lắp, sang lắp mạch được; kiểm tra đạt rồi thì khóa, bấm hay kéo đều không tháo ra được', async () => {
    const page = await visit({ ...SHELL, spots: WHOLE });
    await button(page, 'Kiểm tra').click();
    await button(page, 'Sang lắp mạch').click();
    await button(page, 'Bước trước').click();
    await button(page, 'Sang lắp mạch').waitFor();
    const kept = (): Promise<unknown> => page.evaluate(() => JSON.parse(localStorage.getItem('mybirobot.lap-robot.hamy.8a')!).spots), whole = await kept(), canvas = (await page.locator('.lap-canvas').boundingBox())!;
    await item(page, 4).evaluate((one: HTMLElement) => { one.focus(); one.click(); });
    const [x, y] = await middle(item(page, 4));
    for (const [fromX, fromY] of [[x, y], [canvas.x + canvas.width * 0.56, canvas.y + canvas.height * 0.62], [canvas.x + canvas.width * 0.44, canvas.y + canvas.height * 0.62]] as const) {
      await page.mouse.move(fromX, fromY);
      await page.mouse.down();
      await page.mouse.move(canvas.x + 60, canvas.y + 60, { steps: 4 });
      await page.mouse.up();
    }
    assert.deepEqual(await kept(), whole);
    await button(page, 'Sang lắp mạch').click();
    await button(page, 'Bỏ mạch vào robot').waitFor();
    await page.context().close();
  });
  test('động cơ: kéo vào khớp thì hút vào, đếm số còn lại; nhầm loại thì báo yếu quá và to quá, vỏ trong mờ để thấy chỗ sai; sửa rồi thì qua', async () => {
    const page = await visit({ ...SHELL, spots: { ...WHOLE, rs05a: at('knee'), rs00a: at('hip_yaw') } }), check = button(page, 'Kiểm tra'), report = page.getByRole('dialog'), shot = async (): Promise<string> => (await page.locator('.lap-canvas canvas').screenshot({ style: '.lap-say, .lap-check { visibility: hidden !important; }' })).toString('base64');
    await motor(page, 'rs02').waitFor();
    const solid = await shot();
    await check.click();
    await report.getByText('Đang ở khớp gối. Khớp này nặng việc, động cơ này không đủ khỏe.').waitFor();
    await report.getByText('Đang ở khớp xoay đùi. Khớp này không cần khỏe tới vậy').waitFor();
    await button(page, 'Xem lại robot').click();
    assert.notEqual(await shot(), solid, 'vỏ phải trong mờ để thấy động cơ đỏ bên trong');
    // Trả hai loại sai về khay rồi lắp lại theo thứ tự từ trên xuống.
    for (const kind of ['rs05', 'rs00']) { await motor(page, kind).focus(); await page.keyboard.press('Enter'); }
    await motor(page, 'rs05').getByText('còn 1').waitFor();
    await motor(page, 'rs00').getByText('còn 2').waitFor();
    await motor(page, 'rs05').focus();
    await page.keyboard.press('Enter');
    await motor(page, 'rs00').focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    const fixed = await shot();
    await page.reload();
    await motor(page, 'rs02').waitFor();
    assert.equal(await shot(), fixed, 'sửa hết thì vỏ đặc trở lại, tải lại trang vẫn y như vậy');
    await check.click();
    await button(page, 'Sang lắp mạch').waitFor();
    // Kéo bằng chuột: động cơ ra khỏi khay, thả cạnh hông thì gắn vào.
    await page.evaluate(() => localStorage.setItem('mybirobot.lap-robot.hamy.8a', JSON.stringify({ step: 'shell', spots: {}, have: [] })));
    await page.reload();
    await motor(page, 'rs02').waitFor();
    const stage = (await page.locator('.lap-canvas').boundingBox())!;
    await page.mouse.move(...await middle(motor(page, 'rs02')));
    await page.mouse.down();
    await page.mouse.move(stage.x + stage.width * 0.58, stage.y + stage.height * 0.34, { steps: 5 });
    await page.mouse.up();
    await say(page, 'Đã gắn động cơ RS02');
    await motor(page, 'rs02').getByText('còn 1').waitFor();
    await page.context().close();
  });
  test('bản vẽ: bấm vào thì phóng to giữa màn, bấm ra ngoài hoặc phím Esc thì thu về', async () => {
    const page = await visit(SHELL, 'dark', { reducedMotion: 'no-preference' }), big = page.getByRole('dialog', { name: 'Bản vẽ, nhìn thẳng và nhìn ngang' }), small = button(page, 'Phóng to bản vẽ');
    for (const leave of [() => page.mouse.click(6, 300), () => page.keyboard.press('Escape'), () => button(page, 'Đóng').click()]) {
      await small.click();
      await big.waitFor();
      await page.waitForFunction(() => !document.querySelector('dialog')!.getAnimations().length);
      const { x, y, width, height } = (await big.boundingBox())!;
      assert.ok(width > 700 && Math.abs(x + width / 2 - SMALL.width / 2) < 2 && Math.abs(y + height / 2 - SMALL.height / 2) < 2, 'nằm giữa màn');
      await leave();
      await big.waitFor({ state: 'detached' });
      assert.equal(await small.isVisible(), true);
    }
    await page.context().close();
  });
  test('lắp mạch: đặt sai chỗ thì từ chối, đủ hai đầu thì dây hiện ra, tháo ra được; bàn phím làm được hết', async () => {
    const page = await visit({ step: 'boards', spots: WHOLE, have: [] }), wires = page.locator('.lap-wire');
    await tray(page, 'IMU').waitFor();
    assert.equal(await button(page, 'Bỏ mạch vào robot').isDisabled(), true);
    await carry(page, tray(page, 'IMU'), place(page, 'can'));
    await say(page, 'Chỗ này cần một khối khác: cầu nối tới động cơ');
    await carry(page, tray(page, 'IMU'), place(page, 'imu'));
    await say(page, 'Đúng chỗ rồi! Đã lắp IMU');
    assert.equal(await wires.count(), 0, 'mới có một đầu thì chưa có dây');
    await tray(page, 'Radxa 5B+').focus();
    await page.keyboard.press('Enter');
    await place(page, 'brain').focus();
    await page.keyboard.press('Enter');
    await place(page, 'brain').and(page.locator('[data-here]')).waitFor();
    assert.equal(await wires.count(), 1);
    await button(page, 'Tháo Radxa 5B+').click();
    assert.equal(await wires.count(), 0);
    await tray(page, 'Radxa 5B+').waitFor();
    await page.context().close();
  });
  test('bật thử thiếu khối thì ngã và kể đủ khối thiếu; lắp thêm rồi thử lại; đứng vững thì tay cầm lái được', async () => {
    const page = await visit({ step: 'boards', spots: WHOLE, have: ['switch', 'buck', 'brain', 'can'] });
    await button(page, 'Bỏ mạch vào robot').click();
    assert.equal(await page.locator('.lap-switch').isDisabled(), true, 'chưa có pin thì không bật được');
    await powerOn(page, 36, 'fall', 'E06');
    await page.getByRole('dialog').getByText('Còn thiếu: IMU, USB tay cầm.').waitFor();
    await page.getByRole('dialog').getByRole('button', { name: 'Quay lại lắp mạch' }).click();
    await page.locator('.lap-slot[data-wanted]').nth(1).waitFor();
    await carry(page, tray(page, 'IMU'), place(page, 'imu'));
    await button(page, 'Bỏ mạch vào robot').click();
    await powerOn(page, 36, 'deaf', 'E08');
    await button(page, 'Xem lại robot').click();
    await button(page, 'Bước trước').click();
    await carry(page, tray(page, 'USB tay cầm'), place(page, 'radio'));
    await button(page, 'Bỏ mạch vào robot').click();
    await page.evaluate(() => { const send = Worker.prototype.postMessage, asks: object[] = []; Object.assign(window, { asks }); Worker.prototype.postMessage = function (this: Worker, message: object, ...rest: unknown[]) { asks.push(message); return (send as (...all: unknown[]) => void).call(this, message, ...rest); }; });
    await powerOn(page, 36, 'good');
    const drove = (speed: number): Promise<unknown> => page.waitForFunction((wanted) => { const last = (window as unknown as { asks: { ask: string; speed?: number }[] }).asks.filter(({ ask }) => ask === 'drive').at(-1); return last?.speed !== undefined && Math.abs(last.speed - wanted) < 0.02; }, speed);
    await page.keyboard.down('ArrowUp');
    await drove(0.6);
    await page.keyboard.up('ArrowUp');
    await drove(0);
    await page.locator('.lap-pad').scrollIntoViewIfNeeded();
    // Bấm thẳng vào phím vẽ trên màn cũng lái được.
    const w = page.locator('.lap-keys [data-key="w"]');
    await w.scrollIntoViewIfNeeded();
    await page.mouse.move(...await middle(w));
    await page.mouse.down();
    await drove(0.6);
    await page.mouse.up();
    await drove(0);
    const [x, y] = await middle(page.locator('.lap-pad [data-hand="left"]'));
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y - 90, { steps: 3 });
    await drove(0.6);
    await page.mouse.up();
    await drove(0);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await button(page, 'Sang trang trí robot').click();
    // Robot bước đi trên thanh tải, che kín cho tới khi màn trang trí đã có robot.
    const crossing = page.locator('.walk');
    await crossing.getByText('Robot đang đi sang xưởng trang trí').waitFor();
    assert.equal(await page.locator('.walk-robot i').evaluate(async (one) => { const picture = new Image(); picture.src = /url\("(.+)"\)/.exec(getComputedStyle(one).backgroundImage)![1]!; await picture.decode(); return picture.width / picture.height; }), 24, 'dải hình phải đủ 24 khung vuông');
    await page.locator('.walk[data-phase="finishing"]').waitFor();
    assert.equal(await page.locator('.deco-hint').count(), 1, 'mở ra thì robot đã sẵn trên bục');
    await crossing.waitFor({ state: 'detached' });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('.deco-hint').waitFor();
    await button(page, 'Thoát').click();
    await page.getByRole('heading', { name: 'Chọn robot để chơi' }).waitFor();
    await page.reload();
    await page.getByRole('heading', { name: 'Chọn robot để chơi' }).waitFor();
    await page.getByRole('link', { name: 'Tháo ra lắp lại từ đầu' }).click();
    await item(page, 0).waitFor();
    await button(page, 'Thoát').click();
    await page.getByRole('heading', { name: 'Chọn robot để chơi' }).waitFor();
    await page.context().close();
  });
  test('bàn tay làm mẫu ở cả hai bàn: kéo khối từ khay tới bàn, lặp mãi, rê chuột thì vẫn chạy, bấm vào màn hình mới dừng; đã lắp dở thì không hiện', async () => {
    const tables = [
      { saved: { ...SHELL, spots: {} }, item: '[data-link="hip_pitch"] img', target: '.lap-stage', off: [0, -0.05] },
      { saved: { step: 'boards', spots: WHOLE, have: [] }, item: '[data-board="switch"] svg', target: '[data-place="switch"]', off: [0, 0] },
    ] as const;
    for (const { saved, item: from, target, off } of tables) {
      const page = await visit(saved), hand = page.locator('.guide > svg');
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await hand.waitFor({ state: 'attached' });
      await page.locator('.walk').waitFor({ state: 'detached' });
      // Đầu và cuối đường đi, so với khối trong khay và chỗ thả.
      const gaps = await page.evaluate(async ([from, target, [ox, oy]]) => {
        const guide = document.querySelector('.guide')!, moving = guide.getAnimations()[0]!, middle = (one: Element, dx = 0, dy = 0): [number, number] => { const { left, top, width, height } = one.getBoundingClientRect(); return [left + width * (0.5 + dx), top + height * (0.5 + dy)]; }, now = (): [number, number] => { const { left, top } = guide.getBoundingClientRect(); return [left, top]; };
        const far = ([x0, y0]: [number, number], [x1, y1]: [number, number]): number => Math.hypot(x1 - x0, y1 - y0);
        const forever = moving.effect!.getTiming().iterations;
        moving.pause();
        moving.currentTime = 0;
        const start = far(now(), middle(document.querySelector(from)!));
        moving.currentTime = 2200;
        const end = far(now(), middle(document.querySelector(target)!, ox, oy));
        moving.play();
        return { start: Math.round(start), end: Math.round(end), forever: forever === Infinity };
      }, [from, target, off] as const);
      assert.deepEqual(gaps, { start: 0, end: 0, forever: true });
      await page.mouse.move(300, 300);
      await page.mouse.move(500, 200, { steps: 4 });
      await page.keyboard.press('Shift');
      await page.waitForTimeout(3500);
      assert.equal(await hand.count(), 1, 'qua hơn một vòng vẫn còn');
      await page.locator('.lap h1').click();
      await hand.waitFor({ state: 'detached' });
      await page.context().close();
    }
    const half = await visit({ step: 'boards', spots: WHOLE, have: ['switch'] });
    await place(half, 'buck').waitFor();
    assert.equal(await half.locator('.guide').count(), 0);
    await half.context().close();
  });
  test('lắp pin: kêu tách đúng lúc pin vào khớp, máy quay còn ở sau lưng, không đợi quay về xong mới kêu', async () => {
    const page = await visit({ step: 'boards', spots: WHOLE, have: ALL });
    await button(page, 'Bỏ mạch vào robot').click();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    // Đo ngay trong trang. Tiếng tách bắt đầu ở nguồn âm đầu tiên sau cú bấm.
    const { clicks, before } = await page.evaluate(async () => {
      const heard: number[] = [], make = BaseAudioContext.prototype.createBufferSource;
      BaseAudioContext.prototype.createBufferSource = function (this: BaseAudioContext) { heard.push(performance.now()); return make.call(this); };
      [...document.querySelectorAll('button')].find((one) => one.textContent?.includes('36 V'))!.click();
      // Vừa chọn pin thì công tắc mở ra trong chớp mắt rồi mới khóa lại để chờ pin trượt vào.
      while (!heard.length || !document.querySelector('.lap-switch:enabled')) await new Promise(requestAnimationFrame);
      return { clicks: heard.length, before: performance.now() - heard[0]! };
    });
    // Một tiếng tách gồm ba nguồn âm. Sau khi kêu, máy còn chờ và quay về hơn một giây nữa mới gạt được công tắc.
    assert.equal(clicks, 3);
    assert.ok(before > 1000, `kêu trước khi xong ${Math.round(before)} ms`);
    await page.context().close();
  });
  test('pin 72 V thì nổ, pin 12 V thì yếu, thiếu mạch hạ áp thì cháy máy tính; đổi pin rồi thử lại được', async () => {
    const page = await visit({ step: 'boards', spots: WHOLE, have: ALL });
    await button(page, 'Bỏ mạch vào robot').click();
    await button(page, 'Pin 72 V').click();
    await page.locator('.lap-switch:enabled').click();
    await page.locator('.lap-boom').waitFor();
    const report = page.getByRole('dialog');
    await report.getByRole('heading', { name: 'Úi, điện áp cao quá!' }).waitFor();
    assert.equal(await page.locator('.lap-lights').getAttribute('data-light'), 'bad');
    await report.getByRole('button', { name: 'Chọn pin khác' }).click();
    await powerOn(page, 12, 'fall', 'E03');
    await report.getByRole('heading', { name: 'Pin yếu quá' }).waitFor();
    await report.getByRole('button', { name: 'Chọn pin khác' }).click();
    await powerOn(page, 36, 'good');
    await page.context().close();
    const other = await visit({ step: 'boards', spots: WHOLE, have: ALL.filter((id) => id !== 'buck') });
    await button(other, 'Bỏ mạch vào robot').click();
    await powerOn(other, 36, 'boom', 'E04');
    await other.getByRole('dialog').getByRole('heading', { name: 'Úi, cháy máy tính rồi!' }).waitFor();
    await other.context().close();
  });
  test('thoát ra giữa lúc đang tải, vào lại, thoát nữa: không lỗi, và lần sau vẫn tải được', async () => {
    const page = await enter();
    for (const wait of [0, 150, 500, 900, 1400]) {
      await page.locator('.lap').waitFor();
      await page.waitForTimeout(wait);
      await button(page, 'Thoát').click();
      await page.locator('.deck').waitFor();
      await page.waitForTimeout(250);
      await page.getByRole('link', { name: 'Playground' }).click();
    }
    await item(page, 0).waitFor();
    await page.context().close();
  });
  test('máy không có WebGL thì báo rõ và vẫn thoát ra được', async () => {
    const page = await visit();
    await page.context().addInitScript(() => { HTMLCanvasElement.prototype.getContext = (() => null) as never; });
    await page.reload();
    await page.getByRole('heading', { name: 'Máy này không mở được khung 3D' }).waitFor();
    await button(page, 'Thoát').click();
    await page.locator('.deck').waitFor();
    await page.context().close();
  });
  for (const theme of ['dark', 'light'] as const) test(`bố cục và tiếp cận, nền ${theme}: máy tính, máy tính bảng, điện thoại, cỡ chữ Lớn; lớp 5 không thấy số khó`, async () => {
    for (const [viewport, large] of [[{ width: 1280, height: 800 }, true], [{ width: 820, height: 1100 }, false], [{ width: 360, height: 640 }, false]] as const) {
      const page = await visit(SHELL, theme, { viewport }, '/playground', 'minhan.5a', large);
      await item(page, 0).waitFor();
      const check = async (where: string): Promise<void> => { assert.deepEqual(await seriousIssues(page), [], `${where} ở ${viewport.width}`); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight), `${where} tràn màn ở ${viewport.width}`); };
      // Điện thoại: thẻ thông tin nằm sau một nút, để khung 3D được rộng.
      const phone = viewport.width < 761, read = async (words: string): Promise<void> => { if (phone) await page.locator('.lap-about').click(); await page.getByText(words, { exact: words === 'Nặng' }).waitFor(); assert.equal(await page.getByText('Lực xoay lớn nhất').count(), 0); if (phone) { await check('thẻ thông tin'); await page.getByRole('dialog').getByRole('button', { name: 'Đóng' }).click(); } };
      await item(page, 0).click();
      await read('Cần động cơ');
      await motor(page, 'rs05').click();
      await read('Nặng');
      await check('lắp vỏ');
      await page.evaluate((half) => localStorage.setItem('mybirobot.lap-robot.minhan.5a', half), JSON.stringify({ step: 'boards', spots: WHOLE, have: ['brain', 'imu', 'switch'] }));
      await page.reload();
      await tray(page, 'USB2CAN').click();
      await check('lắp mạch');
      await button(page, 'Bỏ mạch vào robot').click();
      await button(page, 'Pin 36 V').click();
      await page.locator('.lap-switch:enabled').click();
      await page.getByRole('dialog').waitFor();
      await check('bảng lỗi');
      await button(page, 'Xem lại robot').click();
      await page.locator('.lap-switch:enabled').waitFor();
      await check('bật thử');
      await page.context().close();
    }
  });
});
checkQuiet();
