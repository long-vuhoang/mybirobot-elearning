/** Khu quản trị trường trên bản duyệt: vào đúng khu, đọc Excel thật, xem trước, tạo tài khoản, in phiếu. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import type { BrowserContextOptions, Page } from 'playwright-core';
import { button, seriousIssues, withStage } from './helpers.ts';
import { type XlsxCell, xlsxOf } from './xlsx.ts';

const { open, checkQuiet } = withStage();
const HEAD = ['Họ tên', 'Khối', 'Lớp'], TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const excel = (rows: XlsxCell[][], name = 'khoi-8.xlsx') => ({ name, mimeType: TYPE, buffer: xlsxOf({ 'Danh sách': [HEAD, ...rows] }) });
const many = (count: number, room: string): XlsxCell[][] => Array.from({ length: count }, (_, i) => [`Nguyễn Văn ${String.fromCharCode(65 + (i % 26))}${'abcdefgh'[Math.floor(i / 26)]}`, Number.parseInt(room, 10), room]);
const THREE: XlsxCell[][] = [['Vũ Hoàng Long', 8, '8A'], ['Lê Na', 8, '8B'], ['Đặng Thị Ánh Tuyết', 8, '8A']];

async function admin(options: BrowserContextOptions = {}): Promise<Page> {
  const page = await open('/dang-nhap', null, 'dark', options);
  await button(page, 'Quản trị trường').click();
  await page.waitForURL('**/quan-tri');
  await page.getByRole('navigation').getByRole('link', { name: 'Nhập danh sách' }).click();
  await page.getByRole('heading', { name: 'Nhập danh sách' }).waitFor();
  return page;
}
const upload = (page: Page, file: Parameters<ReturnType<Page['locator']>['setInputFiles']>[0]): Promise<void> => page.locator('input[type=file]').setInputFiles(file);
/** Từng dòng của bảng đầu tiên, các ô nối bằng dấu gạch. */
const table = (page: Page): Promise<string[]> => page.locator('.ad-list').first().locator('tbody tr').evaluateAll((rows) => rows.map((row) => [...(row as HTMLTableRowElement).cells].map((cell) => [...cell.childNodes].map((part) => part.textContent).join(' ')).join(' | ')));
const slipsOf = (page: Page): Promise<string[][]> => page.locator('.ad-slip').evaluateAll((all) => all.map((one) => [[...one.querySelector('header')!.children].map((part) => part.textContent).join(' '), ...[...one.querySelectorAll('dd')].map((dd) => dd.textContent!)]));
const signIn = async (page: Page, username: string, password: string): Promise<void> => { await page.getByLabel('Mã trường').fill('THU'); await page.getByLabel('Tên đăng nhập').fill(username); await page.getByLabel('Mật khẩu', { exact: true }).fill(password); await button(page, 'Đăng nhập').click(); };

describe('khu quản trị', { concurrency: 4 }, () => {
  test('học sinh không mở được khu này, và không hề tải mã của nó', async () => {
    const page = await open('/tai-khoan', 'hamy.8a'), asked: string[] = [];
    page.on('request', (request) => asked.push(request.url()));
    for (const path of ['/quan-tri', '/quan-tri/nhap', '/quan-tri/lop']) { await page.goto(new URL(path, page.url()).href); await page.getByRole('heading', { name: 'Không tìm thấy trang này' }).waitFor(); }
    assert.deepEqual(asked.filter((url) => /admin|quan-tri\/|universal|mau-danh-sach/i.test(new URL(url).pathname.replace(/^\/quan-tri(\/nhap|\/lop)?$/, ''))), []);
    await page.context().close();
  });
  test('đăng nhập bằng tay: phải đặt mật khẩu mới, xưng hô là thầy cô; đường dẫn của học sinh đưa về khu quản trị', async () => {
    const page = await open('/dang-nhap', null);
    await signIn(page, 'quantri', 'lan-dau');
    await page.getByRole('heading', { name: 'Đặt mật khẩu của riêng thầy cô' }).waitFor();
    await page.getByLabel(/^Mật khẩu mới/).fill('mat-khau-rieng');
    await page.getByLabel('Nhập lại mật khẩu mới').fill('mat-khau-rieng');
    await button(page, 'Lưu và tiếp tục').click();
    await page.getByRole('heading', { name: 'Tổng quan' }).waitFor();
    for (const path of ['/', '/lo-trinh', '/hoc/thcs.c2.b2', '/playground']) { await page.goto(new URL(path, page.url()).href); await page.waitForURL('**/quan-tri'); }
    await page.getByRole('link', { name: 'Tài khoản' }).click();
    await page.getByRole('heading', { name: 'Thông tin của thầy cô' }).waitFor();
    const text = await page.locator('main').innerText();
    assert.doesNotMatch(text, /\bem\b|Lớp|lời chào|chủ nhiệm/i);
    await page.getByRole('tab', { name: 'Màn hình' }).click();
    assert.deepEqual(await page.locator('.setting strong').allInnerTexts(), ['Nền', 'Cỡ chữ']);
    await page.context().close();
  });
  test('từ Excel tới phiếu: em đã có thì giữ, em mới đăng nhập được bằng phiếu; nhập lại thì không tạo trùng', async () => {
    const page = await admin();
    await upload(page, excel([...THREE, ['Nguyễn Hà My', 8, '8A']]));
    await page.getByText('Tạo mới 3 học sinh trong 2 lớp. Giữ nguyên 1 học sinh đã có tài khoản.').waitFor();
    assert.deepEqual(await table(page), ['8A | 2 | 1', '8B | 1 | 0']);
    await button(page, 'Tạo 3 tài khoản').click();
    await page.getByText('Đã tạo 3 tài khoản').waitFor();
    const slips = await slipsOf(page);
    assert.deepEqual(slips.map(([who, code]) => [who, code]), [['Vũ Hoàng Long 8A', 'THU'], ['Đặng Thị Ánh Tuyết 8A', 'THU'], ['Lê Na 8B', 'THU']]);
    assert.match(slips[0]![2]!, /^longvh\d{2,}$/);
    await button(page, 'Đã in xong, nhập tệp khác').click();
    await upload(page, excel(THREE));
    await page.getByText('Cả danh sách đã có tài khoản').waitFor();
    assert.equal(await page.getByRole('button', { name: /^Tạo/ }).count(), 0);
    await page.getByRole('link', { name: 'Tài khoản' }).click();
    await button(page, 'Đăng xuất').click();
    await signIn(page, slips[0]![2]!, slips[0]![3]!);
    await page.getByRole('heading', { name: 'Đặt mật khẩu của riêng em' }).waitFor();
    await page.getByRole('button', { name: 'Không phải Hoàng Long? Đăng xuất' }).waitFor();
    await page.context().close();
  });
  test('có dòng sai: nói rõ dòng nào sai gì, không tạo được; sửa rồi chọn lại thì được', async () => {
    const page = await admin();
    await upload(page, excel([['Vũ Hoàng Long', 8, '8A'], ['Trần Gia Hân', 4, '4A'], [null, 8, '7A']]));
    await page.getByText('Có 2 dòng cần sửa').waitFor();
    assert.deepEqual(await table(page), ['3 | Trần Gia Hân Dòng 3: chưa hỗ trợ lớp 4. | 4 | 4A', '4 | (trống) Dòng 4: chưa có họ tên. Dòng 4: khối 8 nhưng lớp ghi 7A. | 8 | 7A']);
    assert.equal(await button(page, 'Tạo tài khoản').isDisabled(), true);
    await upload(page, excel([['Vũ Hoàng Long', 8, '8A']]));
    await button(page, 'Tạo 1 tài khoản').waitFor();
    await page.context().close();
  });
  test('viết lại họ tên và tên lớp cho đúng kiểu, thấy được trước khi tạo; tên có số thì báo', async () => {
    const page = await admin();
    await upload(page, excel([['NGUYỄN văn an', 10, '10 a1'], ['trần thị bình', 10, '10A2'], ['LÊ NA', 10, '10 d1'], ['Vũ Chi', 10, 100]]));
    await button(page, 'Tạo 4 tài khoản').waitFor();
    assert.deepEqual(await table(page), ['10A1 | 1 | 0', '10A2 | 1 | 0', '10D1 | 1 | 0', '10E1 | 1 | 0']);
    await page.getByText('Xem 4 dòng trong tệp').click();
    assert.deepEqual(await page.locator('.ad-rows td b').allTextContents(), ['Nguyễn Văn An', 'Trần Thị Bình', 'Lê Na', 'Vũ Chi']);
    await button(page, 'Tạo 4 tài khoản').click();
    await page.locator('.ad-slip').first().waitFor();
    assert.deepEqual((await slipsOf(page)).map(([who]) => who), ['Nguyễn Văn An 10A1', 'Trần Thị Bình 10A2', 'Lê Na 10D1', 'Vũ Chi 10E1']);
    await button(page, 'Đã in xong, nhập tệp khác').click();
    await upload(page, excel([['Nguyễn Văn An 2', 10, '10A1']]));
    await page.getByText('Dòng 2: họ tên không được có số.').waitFor();
    await page.context().close();
  });
  test('tệp không đọc được: nói đúng lý do, và vẫn chọn tệp khác được', async () => {
    const page = await admin(), alert = page.getByRole('alert');
    for (const [file, says] of [
      [{ name: 'cu.xls', mimeType: 'application/vnd.ms-excel', buffer: Buffer.from('x') }, 'kiểu cũ (.xls)'], [{ name: 'anh.xlsx', mimeType: TYPE, buffer: Buffer.from('không phải excel') }, 'Không đọc được tệp này'],
      [{ name: 'thieu.xlsx', mimeType: TYPE, buffer: xlsxOf({ a: [['Họ tên', 'Lớp'], ['An', '8A']] }) }, 'Không thấy cột Khối'],
      [{ name: 'mau.xlsx', mimeType: TYPE, buffer: readFileSync(new URL('../src/screens/admin/mau-danh-sach.xlsx', import.meta.url)) }, 'chưa có học sinh nào'],
      [excel(many(200, '8A').concat(many(200, '8B'), many(101, '8C'))), 'Tệp có 501 học sinh'],
    ] as const) { await upload(page, file); await alert.getByText(says).waitFor(); }
    await upload(page, excel(THREE));
    await button(page, 'Tạo 3 tài khoản').waitFor();
    await page.context().close();
  });
  test('có thể tạo trùng: phải đánh dấu đã xem mới tạo được; đổi năm học thì kiểm tra lại từ đầu', async () => {
    const page = await admin(), create = button(page, 'Tạo 1 tài khoản'), agree = page.getByLabel('Tôi đã xem, vẫn tạo tài khoản');
    await upload(page, excel([['Nguyễn Hà My', 8, '8B']]));
    await page.getByText('Dòng 2: Nguyễn Hà My đã có tài khoản ở lớp 8A.').waitFor();
    assert.equal(await create.isDisabled(), true);
    await agree.check();
    assert.equal(await create.isDisabled(), false);
    await page.getByLabel('Năm học').selectOption({ index: 0 });
    await page.getByText('1 học sinh trùng họ tên với học sinh đã có ở năm học').waitFor();
    assert.deepEqual([await agree.isChecked(), await create.isDisabled()], [false, true]);
    await agree.check();
    await create.click();
    await page.getByText('Đã tạo 1 tài khoản').waitFor();
    await page.context().close();
  });
  test('kéo thả tệp vào khung', async () => {
    const page = await admin(), bytes = [...excel(THREE).buffer];
    const data = await page.evaluateHandle(([all, type]) => { const transfer = new DataTransfer(); transfer.items.add(new File([new Uint8Array(all as number[])], 'keo-tha.xlsx', { type: type as string })); return transfer; }, [bytes, TYPE] as const);
    for (const event of ['dragover', 'drop']) await page.locator('.ad-drop').dispatchEvent(event, { dataTransfer: data });
    await page.getByText('keo-tha.xlsx').waitFor();
    await button(page, 'Tạo 3 tài khoản').waitFor();
    await page.context().close();
  });
  test('mật khẩu trên phiếu: không nằm trong bộ nhớ trình duyệt, sang mục khác quay lại còn đủ, đóng trang thì hỏi, đăng xuất là hết', async () => {
    const page = await admin();
    await upload(page, excel(THREE));
    await button(page, 'Tạo 3 tài khoản').click();
    await page.locator('.ad-slip').first().waitFor();
    const before = await slipsOf(page), stored = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href, document.cookie]));
    for (const [, , , password] of before) assert.ok(!stored.includes(password!));
    await page.getByRole('link', { name: 'Tài khoản' }).click();
    await page.getByRole('link', { name: 'Nhập danh sách' }).click();
    assert.deepEqual(await slipsOf(page), before);
    const asked = page.waitForEvent('dialog');
    void page.reload().catch(() => undefined);
    const dialog = await asked;
    assert.equal(dialog.type(), 'beforeunload');
    await dialog.dismiss();
    await page.getByRole('link', { name: 'Tài khoản' }).click();
    await button(page, 'Đăng xuất').click();
    await button(page, 'Quản trị trường').click();
    await page.getByRole('navigation').getByRole('link', { name: 'Nhập danh sách' }).click();
    await page.getByText('Kéo tệp Excel vào đây').waitFor();
    assert.equal(await page.locator('.ad-slip').count(), 0);
    await page.context().close();
  });
  test('điện thoại: tạo xong thì thấy ngay nút In, sang Tài khoản thì xem từ đầu trang', async () => {
    const page = await admin({ viewport: { width: 393, height: 660 }, hasTouch: true, isMobile: true }), top = (): Promise<number> => page.evaluate(() => scrollY);
    await upload(page, excel([...many(30, '8A'), ['Nguyễn Hà My', 8, '8B']]));
    await page.getByLabel('Tôi đã xem, vẫn tạo tài khoản').check();
    const create = button(page, 'Tạo 31 tài khoản');
    await create.scrollIntoViewIfNeeded();
    await page.evaluate(() => scrollTo(0, 400));
    await create.click();
    const print = button(page, 'In 31 phiếu');
    await print.waitFor();
    assert.equal(await top(), 0);
    const { y, height } = (await print.boundingBox())!;
    assert.ok(y + height <= 660, `nút In nằm ở ${y}`);
    await page.evaluate(() => scrollTo(0, 2000));
    await page.getByRole('link', { name: 'Tài khoản' }).click();
    await page.getByRole('heading', { name: 'Thông tin của thầy cô' }).waitFor();
    assert.equal(await top(), 0);
    await page.context().close();
  });
  test('in phiếu: mỗi lớp sang tờ mới, mỗi tờ 12 phiếu, không phiếu nào bị cắt ngang, chỉ in phần phiếu; in riêng một lớp được', async () => {
    const page = await admin();
    await upload(page, excel([...many(38, '8A'), ...many(13, '8B'), ...many(2, '10A')]));
    await button(page, 'Tạo 53 tài khoản').click();
    await button(page, 'In 53 phiếu').waitFor();
    const sheets = async (): Promise<number> => (await page.pdf({ preferCSSPageSize: true })).toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g)!.length;
    assert.equal(await sheets(), 4 + 2 + 1, '38 em là 4 tờ, 13 em là 2 tờ, 2 em là 1 tờ');
    assert.deepEqual([...new Set((await page.locator('.ad-slip p').allInnerTexts()).map((text) => /, (em|bạn) /.exec(text)![1]))], ['em', 'bạn'], 'THPT xưng bạn');
    await page.locator('.ad-top select').selectOption('8B');
    await button(page, 'In 13 phiếu').waitFor();
    assert.equal(await sheets(), 2);
    await page.emulateMedia({ media: 'print' });
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.ad-bar, .ad-noprint')].map((one) => getComputedStyle(one).display)), ['none', 'none', 'none']);
    await page.context().close();
  });
  for (const theme of ['light', 'dark'] as const) test(`bố cục và tiếp cận, nền ${theme}: từ máy tính tới màn 320 px, mọi trạng thái`, async () => {
    const page = await admin(), sizes = [[1280, 800], [1024, 700], [780, 340], [667, 320], [393, 660], [360, 600], [320, 568]] as const;
    // Tài khoản mẫu bắt đầu ở nền tối.
    if (theme === 'light') await page.getByRole('button', { name: /nền/i }).click();
    await page.locator(`html[data-theme="${theme}"]`).waitFor({ state: 'attached' });
    const look = async (state: string): Promise<void> => {
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height });
        const found = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll<HTMLElement>('.ad-bar a:not(.site-name), .ad-bar button, main button, main a, main select, main summary')].filter((one) => { const { width, height } = one.getBoundingClientRect(); return width > 0 && (width < 43.5 || height < 43.5); }).map((one) => one.textContent || one.getAttribute('aria-label')) }));
        assert.deepEqual(found, { over: 0, small: [] }, `${state} ở ${width} × ${height}`);
      }
      await page.setViewportSize({ width: 1280, height: 800 });
      assert.deepEqual(await seriousIssues(page), [], state);
    };
    await look('chọn tệp');
    await upload(page, excel([['Trần Gia Hân có họ tên rất là dài để thử xem chữ có xuống dòng không', 4, '4A'], ['Nguyễnvănkhôngcódấucáchnàocảđểxemcótrànrangoàikhông', 8, '7A']]));
    await page.getByText('Có 2 dòng cần sửa').waitFor();
    await look('có lỗi');
    await upload(page, excel([...many(30, '8B'), ['Nguyễn Hà My', 8, '8B'], ['Nguyễnvănkhôngcódấucáchnàocảđểxemcótrànrangoàikhông', 8, '8B']]));
    await page.getByLabel('Tôi đã xem, vẫn tạo tài khoản').check();
    await page.getByText('Xem 32 dòng trong tệp').click();
    await look('xem trước, có cảnh báo');
    await button(page, 'Tạo 32 tài khoản').click();
    await page.locator('.ad-slip').first().waitFor();
    await look('phiếu');
    await page.context().close();
  });
});
checkQuiet();
