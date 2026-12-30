/** Tổng quan, lớp và từng học sinh trong khu quản trị, trên bản duyệt. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { BrowserContextOptions, Page } from 'playwright-core';
import { button, seriousIssues, withStage } from './helpers.ts';
import { type XlsxCell, xlsxOf } from './xlsx.ts';

const { open, checkQuiet } = withStage();
const link = (page: Page, name: string | RegExp) => page.getByRole('link', { name });
const nav = (page: Page, name: string): Promise<void> => page.getByRole('navigation').getByRole('link', { name }).click();
/** Vào khu quản trị, có sẵn những em này do nhập từ Excel. Đã "in" phiếu xong. Trả về phiếu của từng em. */
async function school(pupils: [string, string][], options: BrowserContextOptions = {}): Promise<{ page: Page; slips: { name: string; username: string; password: string }[] }> {
  const page = await open('/dang-nhap', null, 'dark', options);
  await button(page, 'Quản trị trường').click();
  await page.getByRole('heading', { name: 'Tổng quan' }).waitFor();
  if (!pupils.length) return { page, slips: [] };
  await nav(page, 'Nhập danh sách');
  await page.locator('input[type=file]').setInputFiles({ name: 'a.xlsx', mimeType: 'x/y', buffer: xlsxOf({ a: [['Họ tên', 'Khối', 'Lớp'], ...pupils.map(([name, room]): XlsxCell[] => [name, Number.parseInt(room, 10), room])] }) });
  await button(page, `Tạo ${pupils.length} tài khoản`).click();
  await page.locator('.ad-slip').first().waitFor();
  const slips = await page.locator('.ad-slip').evaluateAll((all) => all.map((one) => { const [, username, password] = [...one.querySelectorAll('dd')].map((dd) => dd.textContent!); return { name: one.querySelector('header span')!.textContent!, username: username!, password: password! }; }));
  await button(page, 'Đã in xong, nhập tệp khác').click();
  return { page, slips };
}
const signIn = async (page: Page, username: string, password: string): Promise<void> => { await page.getByLabel('Mã trường').fill('THU'); await page.getByLabel('Tên đăng nhập').fill(username); await page.getByLabel('Mật khẩu', { exact: true }).fill(password); await button(page, 'Đăng nhập').click(); };
const signOut = async (page: Page): Promise<void> => { await link(page, 'Tài khoản').click(); await button(page, 'Đăng xuất').click(); await page.getByRole('heading', { name: 'Vào học' }).waitFor(); };
const back = async (page: Page): Promise<void> => { await button(page, 'Quản trị trường').click(); await page.getByRole('heading', { name: 'Tổng quan' }).waitFor(); };
const numbers = (page: Page): Promise<string[]> => page.locator('.ad-sum dd').allTextContents();
const names = (page: Page): Promise<string[]> => page.locator('a.ad-line b').allTextContents();
const PUPILS: [string, string][] = [['Vũ Hoàng Long', '8B'], ['Lê Thị Ánh', '8B'], ['Đặng Văn Đức', '8B'], ['Trần Bình', '10A1']];

describe('quản lý lớp và học sinh', { concurrency: 4 }, () => {
  test('tổng quan: số liệu khớp với danh sách lớp, bấm vào lớp thì mở lớp đó', async () => {
    const { page } = await school(PUPILS);
    await nav(page, 'Tổng quan');
    await link(page, 'Lớp 8B 3 học sinh 0/3 đã đăng nhập').waitFor();
    // Ba học sinh mẫu cộng bốn em vừa nhập. Ba em mẫu coi như đã dùng từ trước.
    await page.waitForFunction(() => document.querySelector('.ad-sum dd')?.textContent !== '–');
    assert.deepEqual(await numbers(page), ['5', '7', '3', '0']);
    assert.deepEqual(await names(page), ['5A', '8A', '8B', '10A1', '11B']);
    await link(page, /^Lớp 8B/).click();
    await page.getByRole('heading', { name: 'Lớp 8B' }).waitFor();
    await page.getByText('3 học sinh, 3 em chưa đăng nhập').waitFor();
    assert.deepEqual(await names(page), ['Lê Thị Ánh', 'Đặng Văn Đức', 'Vũ Hoàng Long'], 'xếp theo tên');
    await page.context().close();
  });
  test('tìm cả trường: gõ không dấu vẫn ra, xóa ô tìm thì về danh sách lớp; tìm trong lớp cũng vậy', async () => {
    const { page } = await school(PUPILS), find = page.getByPlaceholder('Tìm theo họ tên hoặc tên đăng nhập');
    await nav(page, 'Lớp và học sinh');
    for (const [typed, wanted] of [['duc', 'Đặng Văn Đức'], ['ÁNH', 'Lê Thị Ánh'], ['hoang l', 'Vũ Hoàng Long'], ['minhan.5a', 'Trần Minh An']] as const) { await find.fill(typed); await page.getByText('Tìm thấy 1 học sinh.').waitFor(); assert.deepEqual(await names(page), [wanted], typed); }
    await find.fill('khong ai ca');
    await page.getByText('Không tìm thấy học sinh nào.').waitFor();
    await find.fill('');
    await link(page, /^Lớp 8B/).click();
    await page.getByPlaceholder('Tìm trong lớp').fill('anh');
    await link(page, /Lê Thị Ánh/).waitFor();
    assert.deepEqual(await names(page), ['Lê Thị Ánh']);
    await page.context().close();
  });
  test('đặt lại mật khẩu: hiện một lần, in được đúng một phiếu, mật khẩu cũ hết dùng, mật khẩu mới vào được', async () => {
    const { page, slips } = await school(PUPILS), long = slips.find(({ name }) => name === 'Vũ Hoàng Long')!;
    await nav(page, 'Lớp và học sinh');
    await link(page, /^Lớp 8B/).click();
    await link(page, /Vũ Hoàng Long/).click();
    await button(page, 'Đặt lại mật khẩu').click();
    const fresh = await page.locator('.ad-secret .ad-code').innerText();
    assert.notEqual(fresh, long.password);
    assert.equal(await page.locator('.ad-slip').isVisible(), false, 'trên màn đã có khung mật khẩu nên phiếu chỉ để in');
    await page.emulateMedia({ media: 'print' });
    assert.deepEqual([await page.locator('.ad-slip').isVisible(), await page.locator('.ad-secret').isVisible(), await page.locator('.ad-slip dd').allInnerTexts()], [true, false, ['THU', long.username, fresh]]);
    await page.emulateMedia({ media: 'screen' });
    assert.ok(!(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href]))).includes(fresh));
    await signOut(page);
    await signIn(page, long.username, long.password);
    await page.getByRole('alert').getByText('chưa đúng').waitFor();
    await signIn(page, long.username, fresh);
    await page.getByRole('heading', { name: 'Đặt mật khẩu của riêng em' }).waitFor();
    await page.context().close();
  });
  test('cấp lại phiếu cho lớp: hỏi lại trước khi làm, chỉ gồm em chưa đăng nhập và không bị khóa', async () => {
    const { page, slips } = await school(PUPILS), long = slips.find(({ name }) => name === 'Vũ Hoàng Long')!;
    await signOut(page);
    await signIn(page, long.username, long.password);
    for (const label of [/^Mật khẩu mới/, 'Nhập lại mật khẩu mới']) await page.getByLabel(label).fill('mat-khau-cua-em');
    await button(page, 'Lưu và vào học').click();
    await button(page, 'Bỏ qua').click();
    await button(page, 'Bỏ qua').click();
    await signOut(page);
    await back(page);
    await link(page, 'Lớp 8B 3 học sinh 1/3 đã đăng nhập').click();
    await button(page, 'Cấp lại phiếu cho 2 em').click();
    await button(page, 'Thôi').click();
    assert.equal(await page.locator('.ad-slip').count(), 0);
    await link(page, /Lê Thị Ánh/).click();
    await button(page, 'Khóa tài khoản').click();
    await page.getByText('Đã khóa').waitFor();
    assert.equal(await button(page, 'Đặt lại mật khẩu').isDisabled(), true);
    await link(page, 'Lớp 8B').click();
    await button(page, 'Cấp lại phiếu cho 1 em').click();
    await button(page, 'Cấp lại 1 phiếu').click();
    await page.getByText('Đã cấp lại 1 phiếu').waitFor();
    assert.deepEqual(await page.locator('.ad-slip header span:first-child').allTextContents(), ['Đặng Văn Đức']);
    await button(page, 'Đã in xong, về lớp').click();
    await page.getByRole('heading', { name: 'Lớp 8B' }).waitFor();
    await page.context().close();
  });
  test('khóa thì không đăng nhập được, mở khóa thì vào lại bằng mật khẩu cũ', async () => {
    const { page, slips } = await school(PUPILS), { username, password } = slips[0]!, toggle = async (press: string, state: string): Promise<void> => { await nav(page, 'Lớp và học sinh'); await page.getByPlaceholder('Tìm theo họ tên').fill(username); await page.locator('a.ad-line').click(); await button(page, press).click(); await page.locator('.ad-facts').getByText(state).waitFor(); };
    await toggle('Khóa tài khoản', 'Đã khóa');
    await signOut(page);
    await signIn(page, username, password);
    await page.getByRole('alert').getByText('chưa đúng').waitFor();
    await back(page);
    await toggle('Mở khóa tài khoản', 'Chưa đăng nhập');
    await signOut(page);
    await signIn(page, username, password);
    await page.getByRole('heading', { name: 'Đặt mật khẩu của riêng em' }).waitFor();
    await page.context().close();
  });
  test('thêm một em: tên sai thì báo, trùng tên thì hỏi lại, xong thì mở trang em đó kèm mật khẩu', async () => {
    const { page } = await school(PUPILS), name = page.getByLabel('Họ tên học sinh mới của lớp 8B');
    await nav(page, 'Lớp và học sinh');
    await link(page, /^Lớp 8B/).click();
    await button(page, 'Thêm học sinh').click();
    await name.fill('Lê Na 2');
    await button(page, 'Thêm').click();
    await page.getByRole('alert').getByText('Họ tên không được có số.').waitFor();
    await name.fill('LÊ thị ánh');
    await button(page, 'Thêm').click();
    await page.getByRole('alert').getByText('Lớp đã có em Lê Thị Ánh').waitFor();
    await button(page, 'Vẫn thêm em thứ hai').click();
    await page.getByRole('heading', { name: 'Lê Thị Ánh' }).waitFor();
    assert.match(await page.locator('.ad-secret .ad-code').innerText(), /^[a-z0-9]{8}$/);
    await link(page, 'Lớp 8B').click();
    await page.getByText('4 học sinh').waitFor();
    assert.deepEqual(await names(page), ['Lê Thị Ánh', 'Lê Thị Ánh', 'Đặng Văn Đức', 'Vũ Hoàng Long']);
    await page.context().close();
  });
  test('sửa tên, chuyển lớp: tên đăng nhập giữ nguyên, bấm Thôi thì không đổi gì', async () => {
    const { page, slips } = await school(PUPILS), { username } = slips.find(({ name }) => name === 'Lê Thị Ánh')!, facts = page.locator('.ad-facts');
    await nav(page, 'Lớp và học sinh');
    await page.getByPlaceholder('Tìm theo họ tên').fill('thi anh');
    await link(page, /Lê Thị Ánh/).click();
    await button(page, 'Sửa').click();
    await page.getByLabel('Họ tên').fill('Lê Thị Oanh');
    await button(page, 'Thôi').click();
    await page.getByRole('heading', { name: 'Lê Thị Ánh' }).waitFor();
    await button(page, 'Sửa').click();
    await page.getByLabel('Họ tên').fill('lê thị @');
    await button(page, 'Lưu').click();
    await page.getByRole('alert').getByText('Họ tên có ký tự lạ').waitFor();
    await page.getByLabel('Họ tên').fill('lê thị OANH');
    await page.keyboard.press('Enter');
    await page.getByRole('heading', { name: 'Lê Thị Oanh' }).waitFor();
    await button(page, 'Chuyển lớp').click();
    await page.getByLabel('Lớp mới').selectOption({ label: '10A1' });
    await button(page, 'Lưu').click();
    await link(page, 'Lớp 10A1').click();
    await page.getByText('2 học sinh').waitFor();
    assert.deepEqual(await names(page), ['Trần Bình', 'Lê Thị Oanh']);
    await link(page, /Lê Thị Oanh/).click();
    await facts.getByText(username).waitFor();
    await page.context().close();
  });
  test('đặt lại mật khẩu cho một em không làm mất xấp phiếu vừa tạo; phiếu cũ của em đó thì bị bỏ', async () => {
    const { page } = await school([]);
    await nav(page, 'Nhập danh sách');
    await page.locator('input[type=file]').setInputFiles({ name: 'a.xlsx', mimeType: 'x/y', buffer: xlsxOf({ a: [['Họ tên', 'Khối', 'Lớp'], ['Vũ Hoàng Long', 8, '8B'], ['Lê Na', 8, '8B']] }) });
    await button(page, 'Tạo 2 tài khoản').click();
    await page.getByText('Đã tạo 2 tài khoản').waitFor();
    await nav(page, 'Lớp và học sinh');
    await page.getByPlaceholder('Tìm theo họ tên').fill('le na');
    await link(page, /Lê Na/).click();
    await button(page, 'Đặt lại mật khẩu').click();
    await page.locator('.ad-secret').waitFor();
    await nav(page, 'Nhập danh sách');
    assert.deepEqual(await page.locator('.ad-slip header span:first-child').allTextContents(), ['Vũ Hoàng Long']);
    await page.context().close();
  });
  test('xóa hẳn: phải gõ đúng họ tên mới bấm được; xong thì em biến mất, không đăng nhập được, phiếu chưa in cũng mất', async () => {
    const { page, slips } = await school(PUPILS), { username, password } = slips.find(({ name }) => name === 'Lê Thị Ánh')!, yes = button(page, 'Xóa hẳn, không lấy lại'), typed = page.getByLabel('Gõ lại họ tên để xác nhận: Lê Thị Ánh');
    await nav(page, 'Lớp và học sinh');
    await link(page, /^Lớp 8B/).click();
    await link(page, /Lê Thị Ánh/).click();
    await button(page, 'Xóa hẳn').click();
    for (const wrong of ['', 'Lê Thị', 'Le Thi Anh', 'Vũ Hoàng Long']) { await typed.fill(wrong); assert.equal(await yes.isDisabled(), true, wrong); }
    await button(page, 'Thôi').click();
    await button(page, 'Xóa hẳn').click();
    assert.equal(await typed.inputValue(), '', 'mở lại thì phải gõ lại từ đầu');
    await typed.fill('lê thị ÁNH');
    await yes.click();
    await page.getByText('2 học sinh').waitFor();
    assert.deepEqual(await names(page), ['Đặng Văn Đức', 'Vũ Hoàng Long']);
    assert.equal(await page.evaluate((who) => JSON.stringify(localStorage).replaceAll(`"deleted":true`, '').split(who).length - 1, 'Lê Thị Ánh'), 0, 'không còn họ tên trong trình duyệt');
    await page.goBack();
    assert.equal(await page.getByRole('heading', { name: 'Lê Thị Ánh' }).count(), 0);
    await nav(page, 'Nhật ký');
    await page.getByText('Xóa hẳn một học sinh').waitFor();
    await signOut(page);
    await signIn(page, username, password);
    await page.getByRole('alert').getByText('chưa đúng').waitFor();
    await page.context().close();
  });
  test('nhật ký: ghi đủ từng việc, mới nhất trước, giờ Việt Nam; dài thì xem dần từng 50 dòng', async () => {
    const { page } = await school(PUPILS, { timezoneId: 'America/New_York' }), work = (): Promise<string[]> => page.locator('.ad-list tbody td:nth-child(2)').allTextContents();
    await nav(page, 'Lớp và học sinh');
    await link(page, /^Lớp 8B/).click();
    await link(page, /Vũ Hoàng Long/).click();
    for (const press of ['Khóa tài khoản', 'Mở khóa tài khoản', 'Đặt lại mật khẩu']) await button(page, press).click();
    await page.locator('.ad-secret').waitFor();
    await nav(page, 'Nhật ký');
    await page.getByText('Đặt lại mật khẩu cho Vũ Hoàng Long').waitFor();
    assert.deepEqual(await work(), ['Đặt lại mật khẩu cho Vũ Hoàng Long', 'Mở khóa tài khoản của Vũ Hoàng Long', 'Khóa tài khoản của Vũ Hoàng Long', 'Nhập danh sách: 4 học sinh']);
    await page.evaluate(() => { const key = 'mybirobot.ban-duyet', all = JSON.parse(localStorage.getItem(key)!); all.audit = Array.from({ length: 120 }, (_, i) => ({ at: '2026-12-30T17:30:00.000Z', action: 'roster', count: i + 1 })); localStorage.setItem(key, JSON.stringify(all)); });
    // Còn phiếu của em vừa đặt lại chưa in, nên trình duyệt hỏi trước khi tải lại.
    page.once('dialog', (dialog) => void dialog.accept());
    await page.reload();
    await page.getByText('Nhập danh sách: 120 học sinh').waitFor();
    assert.equal(await page.locator('.ad-list tbody td').first().textContent(), '31/12/2026, 00:30');
    for (const wanted of [100, 120]) { await button(page, 'Xem cũ hơn').click(); await page.waitForFunction((n) => document.querySelectorAll('.ad-list tbody tr').length === n, wanted); }
    assert.equal(await button(page, 'Xem cũ hơn').count(), 0);
    assert.equal(new Set(await work()).size, 120);
    await page.context().close();
  });
  test('địa chỉ của lớp hay học sinh không có thật: nói rõ và có đường về', async () => {
    const { page } = await school([]);
    for (const [path, says] of [['/quan-tri/lop/khong-co', 'Không tìm thấy lớp này.'], ['/quan-tri/hoc-sinh/khong-co', 'Không tìm thấy học sinh này.'], ['/quan-tri/lop/%3Cscript%3E', 'Không tìm thấy lớp này.']] as const) { await page.goto(new URL(path, page.url()).href); await page.getByRole('heading', { name: says }).waitFor(); await link(page, 'Về danh sách lớp').click(); await page.getByRole('heading', { name: 'Lớp và học sinh' }).waitFor(); }
    await page.context().close();
  });
  for (const theme of ['light', 'dark'] as const) test(`bố cục và tiếp cận, nền ${theme}: từ máy tính tới màn 320 px, mọi màn quản lý`, async () => {
    const { page } = await school([...PUPILS, ['Nguyễn Thị Minh Khai Hoàng Bảo Ngọc Phương Anh Thư', '8/1'], ['Nguyễnvănkhôngcódấucáchnàocảđểxemcótrànrangoài', '8/1']]);
    if (theme === 'light') await page.getByRole('button', { name: /nền/i }).click();
    await page.locator(`html[data-theme="${theme}"]`).waitFor({ state: 'attached' });
    const look = async (state: string): Promise<void> => {
      for (const [width, height] of [[1280, 800], [1024, 700], [780, 340], [667, 320], [393, 660], [360, 600], [320, 568]] as const) {
        await page.setViewportSize({ width, height });
        const found = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll<HTMLElement>('.ad-bar a:not(.site-name), .ad-bar button, main button, main a, main select, main input')].filter((one) => { const { width, height } = one.getBoundingClientRect(); return width > 0 && (width < 43.5 || height < 43.5); }).map((one) => one.textContent || one.getAttribute('aria-label')) }));
        assert.deepEqual(found, { over: 0, small: [] }, `${state} ở ${width} × ${height}`);
      }
      await page.setViewportSize({ width: 1280, height: 800 });
      assert.deepEqual(await seriousIssues(page), [], state);
    };
    await nav(page, 'Tổng quan');
    await link(page, /^Lớp 8\/1/).waitFor();
    await look('tổng quan');
    await nav(page, 'Lớp và học sinh');
    await page.getByPlaceholder('Tìm theo họ tên').fill('nguyen');
    await page.getByText(/^Tìm thấy/).waitFor();
    await look('tìm');
    await page.getByPlaceholder('Tìm theo họ tên').fill('');
    await link(page, /^Lớp 8\/1/).click();
    await button(page, 'Thêm học sinh').click();
    await look('lớp, đang thêm');
    await button(page, 'Cấp lại phiếu cho 2 em').click();
    await look('lớp, đang hỏi cấp lại');
    await link(page, /Minh Khai/).click();
    await button(page, 'Đặt lại mật khẩu').click();
    await page.locator('.ad-secret').waitFor();
    await button(page, 'Sửa').click();
    await look('một em, đang sửa tên');
    await button(page, 'Thôi').click();
    await button(page, 'Chuyển lớp').click();
    await look('một em, đang chuyển lớp');
    await button(page, 'Xóa hẳn').click();
    await look('một em, đang hỏi xóa');
    await nav(page, 'Nhật ký');
    await page.getByText('Nhập danh sách: 6 học sinh').waitFor();
    await look('nhật ký');
    await page.context().close();
  });
});
checkQuiet();
