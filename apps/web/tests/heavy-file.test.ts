/** Đo thời gian thật: tệp Excel nặng nhất còn được nhận làm trang đứng bao lâu. Để riêng một tệp vì phải chạy một mình, xem test:build trong package.json. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Page } from 'playwright-core';
import { button, withStage } from './helpers.ts';
import { partsOf, zip } from './xlsx.ts';

const { open } = withStage(), SHEET = 'xl/worksheets/sheet1.xml';
/** Tệp có một em đúng, rồi sửa phần bên trong của trang tính và nén lại. */
const bent = (change: (xml: string) => string | Buffer): Buffer => { const parts = partsOf({ 'Danh sách': [['Họ tên', 'Khối', 'Lớp'], ['Lê An', 8, '8A']] }); return zip({ ...parts, [SHEET]: change(parts[SHEET]!) }, { packed: true }); };
async function admin(): Promise<Page> {
  const page = await open('/dang-nhap', null);
  await button(page, 'Quản trị trường').click();
  await page.getByRole('navigation').getByRole('link', { name: 'Nhập danh sách' }).click();
  await page.locator('.ad-drop').waitFor();
  return page;
}

test('tệp nặng nhất còn được nhận: trang không đứng quá 3 giây', async () => {
  const page = await admin();
  for (const buffer of [bent((xml) => Buffer.concat([Buffer.from(xml), Buffer.alloc(9 * 1024 * 1024, ' ')])), bent((xml) => xml.replace('</sheetData>', `${'<row r="3"/>'.repeat(700_000)}</sheetData>`))]) {
    await page.evaluate(() => { const store = window as { longest?: number }; let last = performance.now(); store.longest = 0; setInterval(() => { const now = performance.now(); store.longest = Math.max(store.longest!, now - last); last = now; }, 20); });
    await page.locator('input[type=file]').setInputFiles({ name: 'thu.xlsx', mimeType: 'application/octet-stream', buffer });
    await button(page, 'Tạo 1 tài khoản').or(page.locator('main > [role=alert]')).first().waitFor({ timeout: 15_000 });
    const longest = await page.evaluate(() => (window as { longest?: number }).longest!);
    assert.ok(longest < 3000, `trang đứng ${Math.round(longest)} ms`);
    await page.reload();
    await page.locator('.ad-drop').waitFor();
  }
  await page.context().close();
});
