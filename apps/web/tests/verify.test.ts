/** Màn Kiểm định trên bản duyệt, với gói policy thật. Bản duyệt tự chấm từ bảng số liệu, chấm thật thì xem apps/api/src/verify-submit.test.ts. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { BrowserContextOptions, Page } from 'playwright-core';
import { before, button, entered, leave, seriousIssues, withStage } from './helpers.ts';

const { stage, open, checkQuiet } = withStage();
const LESSON = 'thpt.c5.b2', NEXT = 'thpt.c5.b3', RIGHT = [['Độ bám của sàn', '0,1'], ['Tín hiệu chậm', '30 ms'], ['Độ cứng khớp', '60%'], ['Đeo thêm', '8 kg']] as const;
/** Chỉ bài nào thử khung 3D mới để vẽ, vì máy kiểm thử vẽ bằng CPU nên rất chậm. */
async function openRoom({ draws = false, theme = 'dark' as 'dark' | 'light', change = undefined as ((page: Page) => Promise<unknown>) | undefined, ...options }: { draws?: boolean; theme?: 'dark' | 'light'; change?: (page: Page) => Promise<unknown> } & BrowserContextOptions = {}): Promise<Page> {
  const page = await open('/lo-trinh', 'quanghuy.11b', theme, { reducedMotion: 'reduce', ...options }, before(LESSON, 0));
  if (!draws) await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await change?.(page);
  await page.goto(`${stage().origin}/hoc/${LESSON}`);
  await entered(page);
  await page.getByRole('heading', { name: 'Trong 10 lần đi, bao nhiêu lần robot không ngã?' }).waitFor();
  return page;
}
const option = (page: Page, name: string) => page.getByRole('group', { name: 'Policy này yếu nhất ở điểm nào?' }).getByRole('button', { name });
const pickLevels = async (page: Page, levels: readonly (readonly [string, string])[] = RIGHT): Promise<void> => { for (const [row, level] of levels) await page.getByLabel(`${row}: ngã từ mức`).selectOption({ label: level }); };
const lines = (page: Page): Promise<string[]> => page.locator('.result-body li').allInnerTexts().then((all) => all.map((one) => one.replace(/\s+/g, ' ').trim()));
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true });

describe('kiểm định', { concurrency: 4 }, () => {
  test('trả lời đúng cả ba câu: hai sao, phần viết chờ thầy cô, bài sau mở', async () => {
    const page = await openRoom();
    assert.equal(await page.locator('.verify-cells button').count(), 28);
    assert.equal(await page.getByLabel(/ngã từ mức/).count(), 0, 'câu 1 chưa hỏi ngưỡng');
    assert.equal(await button(page, 'Câu tiếp theo').isDisabled(), true);
    await option(page, 'Tín hiệu chậm').click();
    await button(page, 'Câu tiếp theo').click();
    await page.getByText('Robot bắt đầu ngã từ mức nào?').waitFor();
    await pickLevels(page);
    await button(page, 'Câu tiếp theo').click();
    await page.getByRole('textbox', { name: 'Bạn kết luận gì về policy này?' }).fill('Chậm 30 ms là ngã cả 10 lần.');
    await button(page, 'Nộp bài').click();
    await page.getByRole('heading', { name: 'Đã tìm ra điểm yếu của policy' }).waitFor();
    await page.getByRole('img', { name: '2 trên 3 sao', exact: true }).waitFor();
    assert.deepEqual(await lines(page), ['Đạt: Điểm yếu nhất Đúng', 'Đạt: Ngưỡng ngã Đúng 4 trên 4', 'Chưa đạt: Kết luận Chờ thầy cô chấm']);
    await link(page, 'Làm lại').waitFor();
    await link(page, 'Tiếp tục').click();
    await page.getByRole('status').getByText('Được cộng 40 XP.').waitFor({ state: 'attached' });
    await page.goto(`${stage().origin}/lo-trinh`);
    await page.locator(`[data-lesson="${NEXT}"][data-status="current"]`).waitFor();
    await page.context().close();
  });
  test('sai điểm yếu nhất: không sao, có lời chỉ cách tìm mà không nói đáp án; Làm lại thì câu trả lời cũ còn đó', async () => {
    const page = await openRoom();
    await option(page, 'Mang nặng').click();
    await button(page, 'Câu tiếp theo').click();
    await pickLevels(page, RIGHT.slice(0, 2));
    await button(page, 'Câu tiếp theo').click();
    await button(page, 'Nộp bài').click();
    await page.getByRole('heading', { name: 'Chưa phải điểm yếu nhất' }).waitFor();
    assert.deepEqual(await lines(page), ['Chưa đạt: Điểm yếu nhất Chưa đúng', 'Chưa đạt: Ngưỡng ngã Đúng 2 trên 4', 'Chưa đạt: Kết luận Chưa viết']);
    const text = await page.locator('.result').innerText();
    assert.match(text, /Tìm hàng bị ngã sớm hơn/);
    assert.doesNotMatch(text, /Tín hiệu chậm/);
    assert.equal(await link(page, 'Tiếp tục').count(), 0);
    await link(page, 'Làm lại').click();
    await entered(page);
    // Đang ở câu 3, lùi về từng câu để xem.
    await button(page, 'Quay lại').click();
    assert.equal(await page.getByLabel('Tín hiệu chậm: ngã từ mức').locator('option:checked').innerText(), '30 ms');
    await button(page, 'Quay lại').click();
    assert.equal(await option(page, 'Mang nặng').getAttribute('aria-pressed'), 'true');
    await page.context().close();
  });
  test('chọn rồi bỏ chọn một mức; nộp không cần viết kết luận; thoát ra vào lại vẫn còn bài làm', async () => {
    const page = await openRoom();
    await option(page, 'Tín hiệu chậm').click();
    await button(page, 'Câu tiếp theo').click();
    await pickLevels(page);
    await pickLevels(page, [['Đeo thêm', 'Chọn']]);
    await leave(page);
    await page.waitForURL('**/lo-trinh');
    await page.goto(`${stage().origin}/hoc/${LESSON}`);
    await entered(page);
    assert.deepEqual(await page.locator('.verify-table select option:checked').allInnerTexts(), ['0,1', '30 ms', '60%', 'Chọn']);
    await button(page, 'Câu tiếp theo').click();
    await button(page, 'Nộp bài').click();
    await page.getByRole('img', { name: '1 trên 3 sao', exact: true }).waitFor();
    assert.deepEqual((await lines(page)).slice(1), ['Chưa đạt: Ngưỡng ngã Đúng 3 trên 4', 'Chưa đạt: Kết luận Chưa viết']);
    await link(page, 'Làm lại để lấy thêm sao').waitFor();
    await page.context().close();
  });
  test('mở màn thì không ô nào làm lộ đáp án: chọn sẵn ô đầu, không có chữ chỉ ngưỡng', async () => {
    const page = await openRoom();
    assert.equal(await page.locator('.verify-cells [aria-pressed="true"]').getAttribute('aria-label'), 'Độ bám của sàn 1: 10 trên 10 lần không ngã');
    assert.doesNotMatch(await page.locator('.verify-table').innerText(), /ngã (từ|khi|ở) /i);
    await page.context().close();
  });
  test('chỉ dùng bàn phím: sang câu mới thì con trỏ về đầu câu đó', async () => {
    const page = await openRoom();
    await option(page, 'Tín hiệu chậm').focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement?.textContent === 'Robot bắt đầu ngã từ mức nào?');
    await page.context().close();
  });
  test('xem lại lần chạy trong khung 3D: đúng tệp của ô vừa bấm, đồng hồ chạy, không tải MuJoCo hay mạng nơ-ron', async () => {
    const asked: string[] = [], page = await openRoom({ draws: true, reducedMotion: 'no-preference', change: async (one) => { one.on('request', (request) => asked.push(new URL(request.url()).pathname)); } });
    page.setDefaultTimeout(30_000);
    await page.locator('.bot-cover').waitFor({ state: 'detached' });
    // Đồng hồ chạy là bản đang chọn đã tải xong. Màn chờ biến mất thì chưa chắc.
    await page.locator('.bot-clock').getByText(/^(?!0,0)\d+,\d giây$/).waitFor();
    assert.equal(asked.filter((path) => path.endsWith('.f32')).length, 1, 'chỉ tải bản của ô đang chọn');
    await page.getByRole('button', { name: 'Tín hiệu chậm 30 ms: 0 trên 10 lần không ngã' }).click();
    await page.getByText('Seed 1: Robot bị ngã ở giây 7,3.').waitFor();
    await page.locator('.bot-clock').getByText(/^[1-9],\d giây$/).waitFor();
    assert.ok(asked.some((path) => path.endsWith('/policies/walk-default/delayMs_3.f32')));
    await button(page, 'Xem lại').click();
    await page.locator('.bot-clock').getByText(/^0,\d giây$/).waitFor();
    assert.deepEqual(asked.filter((path) => /mujoco|\.wasm|\.onnx|simulation/i.test(path)), []);
    await page.context().close();
  });
  test('bớt chuyển động: hiện ngay lúc cuối, bấm Xem lại thì mới chạy', async () => {
    const page = await openRoom({ draws: true });
    page.setDefaultTimeout(30_000);
    await page.getByRole('button', { name: 'Tín hiệu chậm 30 ms: 0 trên 10 lần không ngã' }).click();
    await page.locator('.bot-clock').getByText(/^7,\d giây$/).waitFor();
    await button(page, 'Xem lại').click();
    await page.locator('.bot-clock').getByText(/^[01],\d giây$/).waitFor();
    await page.context().close();
  });
  test('máy không có WebGL: nói rõ, vẫn làm bài được', async () => {
    const page = await openRoom();
    await page.getByText('Máy này không mở được khung 3D. Bảng số liệu vẫn đủ để trả lời.').waitFor();
    assert.equal(await page.locator('.bot-canvas canvas').count(), 0);
    await page.context().close();
  });
  test('có thêm một gói policy: hiện danh sách chọn, xem được số liệu của gói kia, câu hỏi vẫn là về gói của bài', async () => {
    const page = await openRoom({ change: async (one) => {
      await one.route('**/policies/index.json', async (route) => { const packs = await (await route.fetch()).json(); await route.fulfill({ json: [...packs, { ...packs[0], id: 'walk-hai', title: 'Đi bộ bản hai' }] }); });
      await one.route('**/policies/walk-hai/verify.json', async (route) => { const report = await (await route.fetch({ url: route.request().url().replace('walk-hai', 'walk-default') })).json(); report.axes[0].cells[0].survived = 7; await route.fulfill({ json: report }); });
    } });
    await page.getByLabel('Policy', { exact: true }).selectOption({ label: 'Đi bộ bản hai' });
    await page.getByRole('button', { name: 'Độ bám của sàn 1: 7 trên 10 lần không ngã' }).waitFor();
    await page.getByText('Câu hỏi của bài là về policy khác.').waitFor();
    assert.equal(await option(page, 'Tín hiệu chậm').count(), 0);
    await button(page, 'Về policy của bài').click();
    await page.getByRole('button', { name: 'Độ bám của sàn 1: 10 trên 10 lần không ngã' }).waitFor();
    await option(page, 'Tín hiệu chậm').waitFor();
    await page.context().close();
  });
  for (const [name, viewport] of [['máy tính', { width: 1280, height: 860 }], ['laptop thấp', { width: 1366, height: 650 }], ['máy tính bảng', { width: 820, height: 1000 }], ['điện thoại', { width: 390, height: 844 }]] as const) test(`cả ba câu không tràn ngang, không lỗi tiếp cận, ${name}`, async () => {
    for (const theme of ['dark', 'light'] as const) {
      const page = await openRoom({ viewport, theme });
      for (let step = 1; step <= 3; step++) {
        if (step === 1) await option(page, 'Tín hiệu chậm').click();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `câu ${step}`);
        assert.deepEqual(await seriousIssues(page), [], `câu ${step}, ${theme}`);
        const last = button(page, step < 3 ? 'Câu tiếp theo' : 'Nộp bài');
        if (viewport.width > 1000) { const box = (await last.boundingBox())!; assert.ok(box.y + box.height <= viewport.height, `nút của câu ${step} nằm trong màn`); }
        if (step < 3) await last.click();
      }
      await page.context().close();
    }
  });
});

checkQuiet();
