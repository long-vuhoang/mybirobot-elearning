/** Các màn kết quả cho nhà trường, trên bản duyệt với số liệu bịa. Luật ở docs/16. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import type { BrowserContextOptions, Page } from 'playwright-core';
import { button, seriousIssues, withStage } from './helpers.ts';
import { unzip } from './xlsx.ts';

const { open, checkQuiet } = withStage();
const CALM = { reducedMotion: 'reduce' } as const, ROOM = '2026-2027-8A', EFFECT = '/quan-tri/hieu-qua';
async function staff(options: BrowserContextOptions = CALM, theme: 'dark' | 'light' = 'light'): Promise<Page> {
  const page = await open('/dang-nhap', null, theme, options);
  await button(page, 'Quản trị trường').click();
  await page.getByRole('heading', { name: 'Tổng quan' }).waitFor();
  return page;
}
const visit = async (page: Page, path: string, heading: string | RegExp): Promise<void> => { await page.goto(new URL(path, page.url()).href); await page.getByRole('heading', { name: heading }).first().waitFor(); };

describe('kết quả cho nhà trường', { concurrency: 4 }, () => {
  test('từ Hiệu quả tới từng em, đổi tab vẫn giữ lớp đang xem, Quay lại về đúng màn trước', async () => {
    const page = await staff();
    await page.getByRole('navigation').getByRole('link', { name: 'Hiệu quả' }).click();
    await page.getByRole('heading', { name: 'Hiệu quả học tập' }).waitFor();
    await page.getByLabel('Xem').selectOption({ label: 'Lớp 8A' });
    await page.getByText('Lớp 8A, 35 học sinh').waitFor();
    await page.getByText('học sinh và số liệu của các lớp mẫu là bịa').waitFor();
    await page.getByText('Chúng chưa chứng minh học sinh giỏi lên nhờ web').waitFor();
    assert.equal(await page.locator('.ad-weeks li').count(), 8);
    await page.getByRole('link', { name: /^2\. Mô-men và động cơ/ }).click();
    await page.getByRole('heading', { name: 'Ý kiến cuối chương' }).waitFor();
    assert.equal(await page.getByRole('combobox', { name: /^Chương/ }).inputValue(), 'thcs.c2');
    assert.equal(await page.getByLabel('Xem').inputValue(), `lop=${ROOM}`);
    await page.getByRole('heading', { name: 'Chương này có giúp em hiểu hơn bài ở lớp không?' }).waitFor();
    await page.getByRole('link', { name: 'Học tập' }).click();
    await page.getByText('Lớp 8A, 35 học sinh').waitFor();
    await page.getByRole('link', { name: 'Xem từng em' }).click();
    await page.getByText(/^35 học sinh, \d+ em cần để ý$/).waitFor();
    const first = page.locator('a.ad-line').first(), name = await first.locator('b').innerText();
    await first.click();
    await page.getByRole('heading', { name, exact: true }).waitFor();
    await page.getByRole('heading', { name: 'Nên học lại' }).waitFor();
    await page.goBack();
    await page.getByText(/em cần để ý$/).waitFor();
    // Hai tab của một lớp chỉ là một bước, nên Quay lại không phải bấm qua từng tab.
    await page.getByRole('link', { name: 'Quản lý' }).click();
    await page.getByLabel('Tìm trong lớp').waitFor();
    await page.goBack();
    await page.getByRole('heading', { name: 'Hiệu quả học tập' }).waitFor();
    await page.context().close();
  });

  test('chưa đủ 5 phiếu thì nói rõ và không có số nào; xóa câu ở ô Khác... phải hỏi lại, số đếm giữ nguyên', async () => {
    const page = await staff();
    await visit(page, `${EFFECT}/y-kien?lop=${ROOM}&chuong=thcs.c5`, 'Ý kiến cuối chương');
    await page.getByText('Chưa có phiếu nào').waitFor();
    await visit(page, '/quan-tri/phieu/phieu-mau', /^Phiếu mẫu/);
    await page.getByText('31 phiếu', { exact: true }).waitFor();
    await page.getByText('Chưa gộp phiếu của lớp 5A').waitFor();
    await page.getByLabel('Xem').selectOption({ label: 'Lớp 5A' });
    await page.getByText('Chưa đủ phiếu để xem').waitFor();
    assert.equal(await page.locator('.ad-ask').count(), 0);
    await page.getByLabel('Xem').selectOption({ label: 'Mọi lớp' });
    await button(page, 'Xóa câu: Nghỉ hè').click();
    assert.equal(await page.getByText('Nghỉ hè').count(), 1);
    await button(page, 'Xóa hẳn câu này').click();
    await page.getByText('Nghỉ hè').waitFor({ state: 'detached' });
    await page.getByRole('listitem').filter({ hasText: 'Khác...' }).getByText('4 em').waitFor();
    await page.context().close();
  });

  test('tải báo cáo Excel: mở được, có đủ các trang, không có tên học sinh', async () => {
    const page = await staff();
    await visit(page, `/quan-tri/lop/${ROOM}/hoc-tap`, 'Lớp 8A');
    const names = await page.locator('a.ad-line b').allInnerTexts();
    await visit(page, `${EFFECT}?lop=${ROOM}`, 'Hiệu quả học tập');
    const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'Tải báo cáo Excel').click()]), text = Object.values(unzip(readFileSync(await file.path()))).join('\n');
    assert.equal(file.suggestedFilename(), 'Hiệu quả học tập, 8A, 2026-2027.xlsx');
    for (const wanted of ['Theo lớp', 'Theo chương', 'Ý kiến học sinh', 'Cách đọc', '2. Mô-men và động cơ']) assert.ok(text.includes(wanted), wanted);
    assert.equal(names.length, 35);
    assert.deepEqual(names.filter((name) => text.includes(name)), []);
    await page.context().close();
  });

  test('địa chỉ trỏ tới lớp hay em không có thì báo rõ, không trắng trang', async () => {
    const page = await staff();
    await visit(page, '/quan-tri/lop/khong-co/hoc-tap', 'Không tìm thấy lớp này.');
    await visit(page, '/quan-tri/hoc-sinh/khong-co/hoc-tap', 'Không tìm thấy học sinh này.');
    await visit(page, `${EFFECT}?lop=khong-co&chuong=x`, 'Hiệu quả học tập');
    await page.getByText('Khối 5, 35 học sinh').waitFor();
    await page.context().close();
  });

  for (const [width, height, theme] of [[320, 568, 'light'], [390, 780, 'dark'], [844, 390, 'light'], [1280, 860, 'dark']] as const) test(`${width}x${height}: không tràn, không ô nào bị cắt, nút đủ to, đủ tương phản`, async () => {
    const page = await staff({ ...CALM, viewport: { width, height } }, theme);
    for (const [path, heading, ready] of [[EFFECT, 'Hiệu quả học tập', '.ad-weeks'], [`${EFFECT}?lop=${ROOM}`, 'Hiệu quả học tập', '.ad-weeks'], [`${EFFECT}/y-kien?lop=${ROOM}`, 'Ý kiến cuối chương', '.ad-ask'], ['/quan-tri/lop/2026-2027-5A/hoc-tap', 'Lớp 5A', 'a.ad-line'], ['/quan-tri/hoc-sinh/hamy.8a/hoc-tap', 'Nguyễn Hà My', '.ad-line'], ['/quan-tri/phieu/phieu-mau', /^Phiếu mẫu/, '.ad-said']] as const) {
      await visit(page, path, heading);
      await page.locator(ready).first().waitFor();
      const state = await page.evaluate(() => {
        const box = (one: Element): DOMRect => one.getBoundingClientRect();
        return {
          over: document.documentElement.scrollWidth - innerWidth,
          // Khung danh sách giấu phần thừa, nên cột bị cắt không làm trang tràn. Phải đo từng ô.
          cut: [...document.querySelectorAll('.ad-line > *')].filter((cell) => box(cell).width > 0 && (box(cell).right > box(cell.closest('.ad-list')!).right + 0.5 || cell.scrollWidth > cell.clientWidth + 1)).map((cell) => cell.textContent),
          small: [...document.querySelectorAll('.ad-tabs a, .ad-main button, .ad-main select, a.ad-line')].filter((one) => box(one).width < 43.5 || box(one).height < 43.5).map((one) => one.textContent),
          twoLines: [...document.querySelectorAll('.ad-tabs a')].filter((one) => box(one).height > 50).length,
        };
      });
      assert.deepEqual(state, { over: 0, cut: [], small: [], twoLines: 0 }, `${path}`);
      assert.deepEqual(await seriousIssues(page), [], path);
    }
    await page.context().close();
  });
});
checkQuiet();
