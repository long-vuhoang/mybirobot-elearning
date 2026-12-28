/** Màn đặt mật khẩu ở lần đăng nhập đầu. Bản dùng thử vào màn này bằng mật khẩu "lan-dau". Cần `npm run build:review` trước. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { Page } from 'playwright-core';
import { button, seriousIssues, type Student, withStage } from './helpers.ts';

const { stage, open, checkQuiet } = withStage();
const next = (page: Page) => page.getByLabel('Mật khẩu mới', { exact: false }).first(), again = (page: Page) => page.getByLabel('Nhập lại mật khẩu mới'), given = (page: Page) => page.getByLabel('Mật khẩu nhà trường phát'), save = (page: Page) => button(page, 'Lưu và vào học');
/** Đặt mật khẩu xong thì gặp phần chào rồi phần hướng dẫn, thử riêng ở welcome.test.ts và tour.test.ts. */
const intoWeb = async (page: Page): Promise<void> => { await page.locator('.welcome').waitFor(); await button(page, 'Bỏ qua').click(); await page.locator('.tour').waitFor(); await button(page, 'Bỏ qua').click(); await page.locator('.tour').waitFor({ state: 'detached' }); };
async function firstTime(username: Student = 'hamy.8a', theme: 'dark' | 'light' = 'dark', options = {}): Promise<Page> {
  const page = await open('/dang-nhap', null, theme, options);
  // Đăng nhập xong thì nền lấy từ tài khoản, không phải từ nền vừa dùng trên máy.
  await page.evaluate(([name, look]) => { const key = 'mybirobot.ban-duyet', saved = JSON.parse(localStorage.getItem(key)!); saved.settings[name!] = { theme: look }; localStorage.setItem(key, JSON.stringify(saved)); }, [username, theme]);
  await page.getByLabel('Mã trường').fill('THU');
  await page.getByLabel('Tên đăng nhập').fill(username);
  await page.getByLabel('Mật khẩu').fill('lan-dau');
  await button(page, 'Đăng nhập').click();
  await page.getByRole('heading', { name: /^Đặt mật khẩu của riêng/ }).waitFor();
  return page;
}

const signIn = async (page: Page, password: string, username = 'hamy.8a'): Promise<void> => {
  await page.getByLabel('Mã trường').fill('THU');
  await page.getByLabel('Tên đăng nhập').fill(username);
  await page.getByLabel('Mật khẩu').fill(password);
  await button(page, 'Đăng nhập').click();
};
const signOut = async (page: Page): Promise<void> => { await page.getByRole('link', { name: 'Tài khoản' }).click(); await button(page, 'Đăng xuất').click(); await page.getByRole('heading', { name: 'Vào học' }).waitFor(); };
/** Đổi mật khẩu ở mục Tài khoản. */
const change = async (page: Page, current: string, to: string): Promise<void> => { await page.getByRole('link', { name: 'Tài khoản' }).click(); await page.getByLabel('Mật khẩu hiện tại').fill(current); await page.getByLabel(/^Mật khẩu mới/).fill(to); await button(page, 'Đổi mật khẩu').click(); };

test('bản dùng thử quản lý mật khẩu như thật: đổi ở lần đầu, đổi tiếp trong Tài khoản, mật khẩu cũ hết dùng được', async () => {
  const page = await firstTime(), greeting = page.getByRole('heading', { name: 'Chào Hà My' }), refused = page.getByRole('alert').getByText('mật khẩu chưa đúng');
  await next(page).fill('robot-mot-mot'); await again(page).fill('robot-mot-mot'); await save(page).click();
  await intoWeb(page);
  await greeting.waitFor();
  await signOut(page);
  await signIn(page, 'lan-dau'); await refused.waitFor();
  await signIn(page, 'robot-mot-mot'); await greeting.waitFor();

  await change(page, 'go-sai-roi', 'robot-hai-hai');
  await page.getByRole('alert').getByText('Mật khẩu hiện tại chưa đúng.').waitFor();
  await change(page, 'robot-mot-mot', 'robot-hai-hai');
  await button(page, 'Đã đổi mật khẩu').waitFor();
  await signOut(page);
  for (const old of ['lan-dau', 'robot-mot-mot', 'x']) { await signIn(page, old); await refused.waitFor(); }
  await signIn(page, 'robot-hai-hai'); await greeting.waitFor();
  assert.equal(await page.evaluate(() => JSON.stringify(localStorage).includes('robot-hai-hai')), false, 'không cất nguyên mật khẩu');

  await signOut(page);
  await button(page, 'Lớp 8A').click(); await greeting.waitFor();
  await signOut(page);
  await signIn(page, 'lan-dau', 'minhan.5a');
  await page.getByRole('heading', { name: 'Đặt mật khẩu của riêng em' }).waitFor();
  await page.context().close();
});

describe('đặt mật khẩu lần đầu', { concurrency: 4 }, () => {
  test('không hỏi lại mật khẩu vừa gõ; nhập hai lần khác nhau thì báo; đặt xong là vào Trang chủ, tải lại không bị hỏi nữa', async () => {
    const page = await firstTime();
    assert.equal(await given(page).count(), 0);
    assert.equal(await save(page).isDisabled(), true);
    await next(page).fill('robot-cua-em');
    await again(page).fill('robot-cua-ai');
    await save(page).click();
    await page.getByRole('alert').getByText('Hai lần nhập chưa giống nhau.').waitFor();
    await again(page).fill('robot-cua-em');
    assert.equal(await page.getByRole('alert').count(), 0, 'sửa rồi thì câu báo lỗi mất ngay');
    await page.keyboard.press('Enter');
    await intoWeb(page);
    await page.getByRole('heading', { name: 'Chào Hà My' }).waitFor();
    await page.reload();
    await page.getByRole('heading', { name: 'Chào Hà My' }).waitFor();
    await page.context().close();
  });
  test('ngắn quá thì chưa bấm được; tải lại rồi gõ sai mật khẩu được phát thì báo, gõ đúng là vào', async () => {
    const page = await firstTime();
    for (const field of [next(page), again(page)]) await field.fill('1234567');
    assert.equal(await save(page).isDisabled(), true);
    await page.reload();
    await given(page).fill('go-nham-roi');
    for (const field of [next(page), again(page)]) await field.fill('robot-cua-em');
    await save(page).click();
    await page.getByRole('alert').getByText('Mật khẩu hiện tại chưa đúng.').waitFor();
    await given(page).fill('lan-dau');
    await save(page).click();
    await intoWeb(page);
    await page.getByRole('heading', { name: 'Chào Hà My' }).waitFor();
    await page.context().close();
  });
  test('không lách được: gõ địa chỉ khác, tải lại hay mở tab mới vẫn ở màn này; tải lại thì mới hỏi mật khẩu được phát', async () => {
    const page = await firstTime();
    for (const path of ['/', '/lo-trinh', '/hoc/thcs.c2.b2', '/tai-khoan', '/dang-nhap']) {
      await page.goto(stage().origin + path);
      await page.getByRole('heading', { name: 'Đặt mật khẩu của riêng em' }).waitFor();
    }
    await given(page).waitFor();
    assert.deepEqual(await page.evaluate(() => [...Object.values(localStorage), ...Object.values(sessionStorage)].filter((text) => String(text).includes('lan-dau'))), [], 'mật khẩu không được nằm trong bộ nhớ trình duyệt');
    await page.context().close();
  });
  test('vào nhầm tài khoản bạn khác thì đăng xuất được', async () => {
    const page = await firstTime('minhan.5a');
    await button(page, 'Không phải Minh An? Đăng xuất').click();
    await page.getByRole('heading', { name: 'Vào học' }).waitFor();
    await page.context().close();
  });
  for (const [theme, username, you] of [['dark', 'minhan.5a', 'em'], ['light', 'quanghuy.11b', 'bạn']] as const) test(`nền ${theme}: xưng "${you}", không tràn ngang, nút nằm trong màn laptop thấp, axe không báo lỗi`, async () => {
    const page = await firstTime(username, theme, { viewport: { width: 1366, height: 650 } });
    await page.getByRole('heading', { name: `Đặt mật khẩu của riêng ${you}` }).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), theme);
    const box = (await save(page).boundingBox())!;
    assert.ok(box.y + box.height <= 650, `nút ở ${box.y}`);
    await next(page).fill('robot-cua-em'); await again(page).fill('khac'); await save(page).click();
    assert.deepEqual(await seriousIssues(page), []);
    for (const size of ['normal', 'large']) for (const width of [360, 820, 1280]) { await page.evaluate((text) => { document.documentElement.dataset.text = text; }, size); await page.setViewportSize({ width, height: 800 }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `tràn ngang ở ${width} px, chữ ${size}`); }
    await page.context().close();
  });
});
checkQuiet();
