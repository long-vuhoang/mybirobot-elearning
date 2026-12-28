/** Phòng thực hành 2D và màn Kết quả. Cần `npm run build:review` trước. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { Page } from 'playwright-core';
import { before, button, seriousIssues, withStage, type Student } from './helpers.ts';

const { stage, open, checkQuiet } = withStage();
const LABS: [string, Student][] = [['lop5.c5.b3', 'minhan.5a'], ['thcs.c5.b2', 'hamy.8a'], ['thpt.c4.b3', 'quanghuy.11b']];
const openLab = (id: string, options = {}, theme: 'dark' | 'light' = 'dark'): Promise<Page> => open(`/hoc/${id}`, LABS.find(([lab]) => lab.split('.')[0] === id.split('.')[0])![1], theme, options, before(id, 0));
const setWeights = async (page: Page, weights: Record<string, number>): Promise<void> => { for (const [name, value] of Object.entries(weights)) await page.getByRole('slider', { name }).fill(String(value)); };
const train = async (page: Page): Promise<void> => { await page.getByRole('button', { name: /^(Huấn luyện|Huấn luyện lại|Dạy con lắc)$/ }).click(); await page.getByRole('button', { name: /^(Huấn luyện|Huấn luyện lại|Dạy con lắc)$/ }).waitFor(); };
const stars = (page: Page, n: number) => page.getByRole('img', { name: `${n} trên 3 sao`, exact: true });

// Đo độ mượt trước và chạy một mình, để các kiểm thử khác không làm nhiễu.
test('kéo thanh trượt vẫn mượt trong lúc huấn luyện', async () => {
  const page = await openLab('thcs.c5.b2');
  await page.evaluate(() => { (globalThis as any).long = []; new PerformanceObserver((list) => (globalThis as any).long.push(...list.getEntries().map((entry) => entry.duration))).observe({ type: 'longtask' }); });
  await button(page, 'Huấn luyện').click();
  for (let i = 0; i <= 10; i++) await page.getByRole('slider', { name: 'Hướng lên trên' }).fill((i / 10).toFixed(1));
  await button(page, 'Huấn luyện lại').waitFor();
  await page.getByText('Phần thưởng đã đổi').waitFor();
  assert.deepEqual(await page.evaluate(() => (globalThis as any).long as number[]), [], 'không có tác vụ nào chặn trang quá 50 ms');
  await page.context().close();
});

describe('luồng học', { concurrency: 4 }, () => {
  test('THCS: từ lúc chưa đạt tới ba sao, nộp bài, xem kết quả, mở bài kế tiếp', async () => {
    const page = await openLab('thcs.c5.b2');
    await page.getByText('Đặt phần thưởng rồi bấm Huấn luyện').waitFor();
    await train(page);
    await page.getByText('Con lắc quay tít, không chịu dừng').waitFor();
    assert.equal(await button(page, 'Nộp bài').count(), 0, 'chưa có sao thì không nộp được');

    await setWeights(page, { 'Hướng lên trên': 1, 'Quay nhanh': 0, 'Dùng nhiều lực': 0 });
    await page.getByText('Phần thưởng đã đổi').waitFor();
    await train(page);
    await page.getByText('Mô-men trung bình 1,10 N·m', { exact: true }).waitFor();
    await stars(page, 2).waitFor();
    await setWeights(page, { 'Quay nhanh': 0.2 });
    assert.equal(await button(page, 'Nộp bài').count(), 0, 'sao cũ không thuộc về phần thưởng vừa đổi');
    await setWeights(page, { 'Quay nhanh': 0 });
    await button(page, 'Nộp bài').click();

    await page.waitForURL('**/hoc/thcs.c5.b2/ket-qua');
    await page.getByRole('heading', { name: 'Con lắc đã đứng vững' }).waitFor();
    await page.reload();
    await page.getByText('1,10 N·m').waitFor();
    await page.getByRole('link', { name: 'Làm lại để lấy sao thứ ba' }).click();
    assert.equal(await page.getByRole('slider', { name: 'Hướng lên trên' }).inputValue(), '1', 'làm lại thì giữ phần thưởng lần trước');
    await setWeights(page, { 'Quay nhanh': 0.2, 'Dùng nhiều lực': 0.1 });
    await train(page);
    await page.getByText('Đứng vững 8 trên 10 lần, lại ít tốn lực').waitFor();
    await button(page, 'Nộp bài').click();
    await stars(page, 3).waitFor();
    await page.getByRole('link', { name: 'Bài tiếp theo' }).click();
    await page.waitForURL('**/lo-trinh');
    await page.getByRole('link', { name: 'Học tiếp' }).waitFor();
    await page.getByRole('button', { name: /^Dựng con lắc lên đỉnh/ }).click();
    await page.getByText('Đạt 3 trên 3 sao').waitFor();

    // Nộp lại kém hơn thì vẫn giữ ba sao.
    await page.getByRole('link', { name: 'Học lại' }).click();
    await setWeights(page, { 'Hướng lên trên': 1, 'Quay nhanh': 0, 'Dùng nhiều lực': 0 });
    await train(page);
    await button(page, 'Nộp bài').click();
    await stars(page, 2).waitFor();
    await page.getByRole('link', { name: 'Bài tiếp theo' }).click();
    await page.getByRole('button', { name: /^Dựng con lắc lên đỉnh/ }).click();
    await page.getByText('Đạt 3 trên 3 sao').waitFor();
    await page.context().close();
  });

  test('lần đầu xong bài thực hành thì có pháo giấy ở Lộ trình', async () => {
    const page = await openLab('lop5.c5.b3');
    await button(page, 'Hướng lên trên').click();
    await train(page);
    await page.getByText('Con lắc đứng lên rồi!').waitFor();
    assert.equal(await page.getByText('N·m').count(), 0, 'lớp 5 không thấy mô-men');
    await button(page, 'Nộp bài').click();
    await page.getByRole('link', { name: 'Bài tiếp theo' }).click();
    await page.locator('.confetti').waitFor({ state: 'attached' });
    await page.context().close();
  });

  test('lớp 5: hai thẻ kia cho thấy hậu quả của phần thưởng', async () => {
    const page = await openLab('lop5.c5.b3');
    await train(page);
    await page.getByText('Con lắc quay tít, không chịu dừng').waitFor();
    await button(page, 'Nằm yên').click();
    await train(page);
    await page.getByText('Con lắc nằm im').waitFor();
    await page.context().close();
  });

  test('THPT: hàm mẫu đạt ba sao, lỗi được nói bằng tiếng Việt, lặp vô tận bị tắt mà trang vẫn dùng được', async () => {
    const page = await openLab('thpt.c4.b3'), code = page.getByRole('textbox', { name: 'Hàm phần thưởng' }), sample = await code.inputValue();
    await train(page);
    await page.getByText('Cả ba lần huấn luyện đều đứng vững từ 8 trên 10').waitFor();
    for (const [body, message] of [
      ['function reward( {', /Code viết sai cú pháp/],
      ['function reward({ angle }) { return goc; }', /Không có gì tên là "goc"/],
      ['function reward() { return "1"; }', /Hàm phải trả về một con số ở mọi trạng thái/],
      ['function reward() { while (true) {} }', /Hàm phần thưởng chạy mãi không dừng/],
      ['while (true) {}', /Hàm phần thưởng chạy mãi không dừng/],
    ] as const) {
      await code.fill(body);
      await train(page);
      await page.getByText(message).waitFor();
      assert.equal(await button(page, 'Nộp bài').count(), 0);
    }
    await page.reload();
    assert.equal(await code.inputValue(), 'while (true) {}', 'tải lại trang vẫn còn code đang viết');
    await code.fill(sample);
    await train(page);
    await button(page, 'Nộp bài').waitFor();
    await page.context().close();
  });

  test('code học sinh gọi mạng thì bị CSP của Worker chặn, không phải vì thiếu hàm fetch', async () => {
    const page = await openLab('thpt.c4.b3'), reached: string[] = [], origin = stage().origin;
    page.on('response', (response) => { if (response.url().includes('favicon')) reached.push(response.url()); });
    await page.getByRole('textbox', { name: 'Hàm phần thưởng' }).fill(`
      if (typeof fetch !== 'function') throw new Error('thiếu fetch');
      let blocked = '';
      addEventListener('securitypolicyviolation', (event) => { blocked = event.effectiveDirective; });
      fetch('${origin}/favicon.svg?lot').catch(() => undefined);
      let calls = 0;
      function reward({ angle }) { if (++calls > 200000) throw new Error('CSP: ' + blocked); return Math.cos(angle); }`);
    await train(page);
    await page.getByText('CSP: connect-src').waitFor();
    assert.deepEqual(reached, []);
    await page.context().close();
  });

  test('chỉ tệp Worker nhận CSP riêng, trang chính giữ CSP cũ', async () => {
    const page = await openLab('thpt.c4.b3'), policies = new Map<string, string | undefined>();
    page.on('response', (response) => { policies.set(new URL(response.url()).pathname.split('/')[1]!, response.headers()['content-security-policy']); });
    await page.reload();
    await train(page);
    assert.equal(policies.get('student'), "default-src 'none'; script-src 'unsafe-eval'; connect-src 'none'");
    assert.match(policies.get('hoc')!, /^default-src 'self'; script-src 'self' 'wasm-unsafe-eval'/);
    await page.context().close();
  });

  test('mở thẳng màn Kết quả khi chưa nộp thì vào bài', async () => {
    const page = await open('/hoc/thcs.c5.b2/ket-qua', 'hamy.8a', 'dark', {}, before('thcs.c5.b2', 0));
    await page.waitForURL('**/hoc/thcs.c5.b2');
    await page.context().close();
  });
});

describe('bố cục và tiếp cận', { concurrency: true }, () => {
  for (const [id] of LABS) for (const theme of ['dark', 'light'] as const) test(`${id} nền ${theme}`, async () => {
    const page = await openLab(id, { reducedMotion: 'reduce', viewport: { width: 1366, height: 650 } }, theme), wide = (): Promise<number> => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.deepEqual(await seriousIssues(page), [], 'lúc mở bài');
    if (id.startsWith('lop5')) await button(page, 'Hướng lên trên').click();
    if (id.startsWith('thcs')) await setWeights(page, { 'Hướng lên trên': 1, 'Quay nhanh': 0 });
    await train(page);
    assert.deepEqual(await seriousIssues(page), [], 'lúc có kết quả');
    for (const name of ['Nộp bài', 'Huấn luyện lại']) { const box = (await button(page, name).boundingBox())!; assert.ok(box.y >= 0 && box.y + box.height <= 650, `${name} phải nằm trong màn laptop thấp`); }
    if (!id.startsWith('lop5')) {
      const frame = (await page.getByRole('region', { name: 'Phần thưởng' }).boundingBox())!, curve = (await page.getByRole('img', { name: /^Số lần đứng vững/ }).boundingBox())!;
      assert.ok(curve.y + curve.height <= frame.y + frame.height, 'thấy trọn đường cong học mà không phải cuộn');
    }
    for (const size of ['normal', 'large']) {
      await page.evaluate((text) => { document.documentElement.dataset.text = text; }, size);
      for (const width of [390, 820, 1280]) { await page.setViewportSize({ width, height: 860 }); assert.ok(await wide() <= 0, `phòng 2D tràn ngang ở ${width} px, chữ ${size}`); }
    }
    await button(page, 'Nộp bài').click();
    await page.getByRole('link', { name: 'Bài tiếp theo' }).waitFor();
    assert.deepEqual(await seriousIssues(page), [], 'màn Kết quả');
    for (const width of [390, 820, 1280]) { await page.setViewportSize({ width, height: 860 }); assert.ok(await wide() <= 0, `Kết quả tràn ngang ở ${width} px`); }
    await page.context().close();
  });
});

checkQuiet();
