/** Tệp Excel hỏng, tệp cố làm sập trang, và chữ cố chạy mã trong trang. Trên trình duyệt thật, có CSP như máy chủ thật. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { Page } from 'playwright-core';
import { button, withStage } from './helpers.ts';
import { partsOf, type XlsxCell, xlsxOf, zip } from './xlsx.ts';

const { open, checkQuiet } = withStage();
const HEAD = ['Họ tên', 'Khối', 'Lớp'], AN: XlsxCell[] = ['Lê An', 8, '8A'], SHEET = 'xl/worksheets/sheet1.xml', MB = 1024 * 1024;
const file = (buffer: Buffer, name = 'thu.xlsx') => ({ name, mimeType: 'application/octet-stream', buffer });
/** Tệp có một em đúng, rồi sửa phần bên trong của trang tính. */
const bent = (change: (xml: string) => string | Buffer, options?: Parameters<typeof zip>[1], more: Record<string, string | Buffer> = {}): Buffer => { const parts = partsOf({ 'Danh sách': [HEAD, AN] }); return zip({ ...parts, [SHEET]: change(parts[SHEET]!), ...more }, options); };
const addRows = (rows: string) => (xml: string): string => xml.replace('</sheetData>', `${rows}</sheetData>`);
const cell = (at: string, text: string): string => `<c r="${at}" t="inlineStr"><is><t>${text}</t></is></c>`;

/** Thêm chừng này MB khoảng trắng vào cuối. Nối bằng Buffer và chỉ vừa đủ quá mức cho phép: tạo hàng trăm MB chữ thì tiến trình kiểm thử đứng im vài giây, các bài chạy cạnh hỏng oan. */
const swollen = (megabytes: number) => (xml: string): Buffer => Buffer.concat([Buffer.from(xml), Buffer.alloc(megabytes * MB, ' ')]);

async function admin(): Promise<Page> {
  const page = await open('/dang-nhap', null);
  await button(page, 'Quản trị trường').click();
  await page.getByRole('navigation').getByRole('link', { name: 'Nhập danh sách' }).click();
  await page.locator('.ad-drop').waitFor();
  return page;
}
/** Chọn tệp rồi chờ một trong hai: nhận được em Lê An, hoặc báo lỗi tệp. Trang sập hay treo thì bài hỏng. */
async function outcome(page: Page, buffer: Buffer, name?: string): Promise<string> {
  await page.locator('input[type=file]').setInputFiles(file(buffer, name));
  const fine = button(page, 'Tạo 1 tài khoản'), trouble = page.locator('main > [role=alert], .ad-note[data-tone=retry]');
  await fine.or(trouble).first().waitFor({ timeout: 15_000 });
  const said = await fine.isVisible() ? 'nhận' : (await trouble.first().textContent())!;
  // Về lại màn chọn tệp để thử tệp sau trên đúng trang này.
  await page.reload();
  await page.locator('.ad-drop').waitFor();
  return said;
}

describe('tệp Excel lạ', { concurrency: 3 }, () => {
  test('ô lạc ở rất xa: bỏ ô đó, vẫn nhận danh sách, không hết bộ nhớ', async () => {
    const page = await admin();
    for (const [what, buffer] of Object.entries({
      'ô có chữ ở góc cuối cùng của Excel': bent(addRows(`<row r="1048576">${cell('XFD1048576', 'x')}</row>`)),
      'ô trống có định dạng ở cuối cột, do tô màu cả cột': bent(addRows('<row r="1048576" spans="1:3"><c r="A1048576" s="1"/><c r="C1048576" s="1"/></row>')),
      'dòng trống ở cuối trang': bent(addRows('<row r="1048576" ht="20"/>')),
      'ô ở cột cuối cùng': bent((xml) => xml.replace('</row></sheetData>', `${cell('XFD2', 'x')}</row></sheetData>`)),
      'vùng dữ liệu ghi quá rộng': bent((xml) => xml.replace('<sheetData>', '<dimension ref="A1:XFD1048576"/><sheetData>')),
    })) assert.equal(await outcome(page, buffer), 'nhận', what);
    await page.context().close();
  });
  test('tệp cố làm sập trang: báo không đọc được trong vài giây, trang vẫn dùng tiếp được', async () => {
    const page = await admin();
    for (const [what, buffer] of Object.entries({
      'bom nén bung ra 60 MB': bent(swollen(60), { packed: true }),
      'bung ra ngay trên mức cho phép': bent(swollen(10), { packed: true }),
      'bom nén ghi gian là chỉ có 1 KB': bent(swollen(60), { packed: true, claim: 1024 }),
      'ghi gian là 4 GB': bent((xml) => xml, { packed: true, claim: 0xfffffff0 }),
      'địa chỉ ô không có thật': bent(addRows(`<row r="99999999999">${cell('ZZZZZZ99999999999', 'x')}</row>`)),
      'ô ở xa viết kiểu lạ để lách': bent(addRows(`<row a=">" r='1048576'><c a=">" r='XFD1048576'><v>1</v></c></row>`)),
      'dòng ở xa không đóng thẻ': bent((xml) => xml.replace('</sheetData>', '<row r="1048576">'.repeat(200_000))),
    })) { const said = await outcome(page, buffer); assert.ok(said === 'nhận' || said.startsWith('Không đọc được tệp này'), `${what}: ${said}`); }
    assert.equal(await outcome(page, xlsxOf({ a: [HEAD, AN] })), 'nhận', 'sau tất cả, tệp đúng vẫn nhập được');
    await page.context().close();
  });
  test('tệp nặng nhất còn được nhận: trang không đứng quá 3 giây', async () => {
    const page = await admin();
    for (const buffer of [bent(swollen(9), { packed: true }), bent((xml) => xml.replace('</sheetData>', `${'<row r="3"/>'.repeat(700_000)}</sheetData>`), { packed: true })]) {
      await page.evaluate(() => { const store = window as { longest?: number }; let last = performance.now(); store.longest = 0; setInterval(() => { const now = performance.now(); store.longest = Math.max(store.longest!, now - last); last = now; }, 20); });
      await page.locator('input[type=file]').setInputFiles(file(buffer));
      await button(page, 'Tạo 1 tài khoản').or(page.locator('main > [role=alert]')).first().waitFor({ timeout: 15_000 });
      const longest = await page.evaluate(() => (window as { longest?: number }).longest!);
      assert.ok(longest < 3000, `trang đứng ${Math.round(longest)} ms`);
      await page.reload();
      await page.locator('.ad-drop').waitFor();
    }
    await page.context().close();
  });
  test('không phải tệp Excel, hoặc hỏng: nói rõ phải làm gì', async () => {
    const page = await admin(), good = xlsxOf({ a: [HEAD, AN] });
    for (const [what, buffer, name, says] of [
      ['trống', Buffer.alloc(0), 'a.xlsx', 'Không đọc được'], ['đứt giữa chừng', good.subarray(0, 900), 'a.xlsx', 'Không đọc được'], ['đảo lộn', Buffer.from(good).reverse(), 'a.xlsx', 'Không đọc được'],
      ['trang web đổi đuôi', Buffer.from('<html><table><tr><td>Họ tên</td></tr></table></html>'), 'a.xlsx', 'Không đọc được'], ['zip không có gì', zip({}), 'a.xlsx', 'Không đọc được'], ['zip của thứ khác', zip({ 'word/document.xml': '<x/>' }), 'a.xlsx', 'Không đọc được'],
      ['XML hỏng', bent((xml) => xml.slice(0, xml.length / 2)), 'a.xlsx', 'Không đọc được'],
      ['CSV', Buffer.from('Họ tên,Khối,Lớp\nLê An,8,8A'), 'a.csv', 'Web chưa đọc tệp CSV'], ['CSV viết hoa đuôi', Buffer.from('x'), 'A.CSV', 'Web chưa đọc tệp CSV'], ['Excel cũ', Buffer.from('x'), 'a.XLS', 'kiểu cũ (.xls)'],
      ['nặng quá', Buffer.alloc(5 * MB + 1), 'a.xlsx', 'nặng quá 5 MB'],
    ] as const) assert.ok((await outcome(page, buffer, name)).includes(says), what);
    await page.context().close();
  });
  test('XML gọi tệp ngoài hay tự nhân lên: không đọc tệp, không bung ra, không gọi mạng', async () => {
    const page = await admin(), asked: string[] = [], bomb = '<!DOCTYPE x [<!ENTITY a "AAAAAAAAAA"><!ENTITY b "&a;&a;&a;&a;&a;&a;&a;&a;&a;&a;"><!ENTITY c "&b;&b;&b;&b;&b;&b;&b;&b;&b;&b;">]>';
    page.on('request', (request) => asked.push(request.url()));
    for (const [prolog, entity] of [['<!DOCTYPE x [<!ENTITY xxe SYSTEM "file:///etc/passwd">]>', '&xxe;'], ['<!DOCTYPE x [<!ENTITY xxe SYSTEM "http://127.0.0.1:9/lay-trom">]>', '&xxe;'], [bomb, '&c;']] as const) {
      const said = await outcome(page, bent((xml) => xml.replace('?>', `?>${prolog}`).replace('Lê An', entity)));
      assert.ok(said.startsWith('Không đọc được') || said.includes('dòng cần sửa'), said.slice(0, 80));
      assert.ok(said.length < 300);
    }
    assert.deepEqual(asked.filter((url) => url.includes('lay-trom') || url.startsWith('file:')), []);
    await page.context().close();
  });
  test('ô sai kiểu: lỗi công thức, đúng/sai, ngày, số lẻ, công thức; hình và macro kèm theo thì bỏ qua', async () => {
    const page = await admin(), swap = (from: string, to: string) => bent((xml) => xml.replace(from, to)), name = cell('A2', 'x').replace('x', 'Lê An').replace('<t>', '<t xml:space="preserve">');
    assert.ok(partsOf({ a: [HEAD, AN] })[SHEET]!.includes(name));
    for (const [what, buffer, says] of [
      ['họ tên là #N/A', swap(name, '<c r="A2" t="e"><v>#N/A</v></c>'), 'dòng cần sửa'], ['họ tên là TRUE', swap(name, '<c r="A2" t="b"><v>1</v></c>'), 'dòng cần sửa'], ['họ tên là số', swap(name, '<c r="A2"><v>12345</v></c>'), 'dòng cần sửa'],
      ['họ tên là ngày', swap(name, '<c r="A2" s="1"><v>45000</v></c>'), 'dòng cần sửa'], ['khối là số lẻ', swap('<v>8</v>', '<v>8.5</v>'), 'dòng cần sửa'], ['khối là số rất lớn', swap('<v>8</v>', '<v>1e308</v>'), 'dòng cần sửa'],
      ['khối do công thức tính ra', swap('<v>8</v>', '<f>4+4</f><v>8</v>'), 'nhận'], ['công thức mở chương trình', swap(name, `<c r="A2" t="str"><f>cmd|'/c calc'!A1</f><v>Lê An</v></c>`), 'nhận'],
      ['kèm macro, hình và đường dẫn lạ', bent((xml) => xml, {}, { 'xl/vbaProject.bin': Buffer.alloc(1000, 1), 'xl/media/a.png': Buffer.alloc(1000, 2), '../../../etc/passwd': 'x', __proto__x: 'x' }), 'nhận'],
    ] as const) assert.ok((await outcome(page, buffer)).includes(says), what);
    await page.context().close();
  });
  test('chữ cố chạy mã: tên tệp, tên trang tính, họ tên, lớp, tiêu đề đều chỉ hiện ra như chữ thường', async () => {
    const page = await admin(), evil = '<img src=x onerror="window.hacked=1"><script>window.hacked=1</script>';
    await page.locator('input[type=file]').setInputFiles(file(xlsxOf({ 'Danh sách': [HEAD, [evil, 8, evil], [evil, evil, '8A']], [evil.slice(0, 30)]: [['x']] }), `${evil}.xlsx`));
    await page.getByText('Có 2 dòng cần sửa').waitFor();
    assert.ok((await page.locator('main').textContent())!.includes(evil), 'chữ vẫn hiện đủ để quản trị biết mà sửa');
    assert.deepEqual(await page.evaluate(() => [(window as { hacked?: number }).hacked, document.querySelectorAll('main img, main script').length]), [undefined, 0]);
    await page.context().close();
  });
  test('từ tục và tên gõ tạm: hiện cảnh báo, phải đánh dấu đã xem mới tạo được', async () => {
    const page = await admin();
    await page.locator('input[type=file]').setInputFiles(file(xlsxOf({ a: [HEAD, ['test', 8, '8A']] })));
    await page.getByText('Dòng 2: họ tên "Test" không giống họ tên thật.').waitFor();
    assert.equal(await button(page, 'Tạo 1 tài khoản').isDisabled(), true);
    await page.context().close();
  });
});
checkQuiet();
