/** iPhone từ chối vùng nhớ dùng chung xin quá lớn: https://bugs.webkit.org/show_bug.cgi?id=255103. Máy tính không từ chối, kể cả Safari trên máy tính, nên phải đóng giả. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { Page } from 'playwright-core';
import { allDone, before as upTo, button, withStage } from './helpers.ts';
import { robotLab } from './robot-lab.ts';

const { stage, open } = withStage(), { ready } = robotLab(stage, open);

/** Worker mô phỏng chỉ xin được tới most trang nhớ dùng chung, mỗi trang 64 KB. */
const limit = (page: Page, most: number): Promise<unknown> => page.route('**/simulation/*.js', async (route) => {
  const response = await route.fetch(), refuse = `WebAssembly.Memory = new Proxy(WebAssembly.Memory, { construct(Real, [wish]) { if (wish.shared && wish.maximum > ${most}) throw new RangeError('Out of memory'); return new Real(wish); } });`;
  await route.fulfill({ response, body: refuse + await response.text() });
});
const IPHONE = 4096;

describe('máy chỉ cho xin ít bộ nhớ, như iPhone', () => {
  test('trò chơi mở được bộ mô phỏng', async () => {
    const page = await open('/tai-khoan', 'hamy.8a', 'dark', {}, allDone('hamy.8a'));
    await limit(page, IPHONE);
    await page.goto(`${stage().origin}/playground/choi/race`);
    await button(page, 'Bắt đầu').waitFor({ timeout: 30_000 });
  });

  test('phòng 3D của bài học mở được robot', async () => {
    const page = await open('/tai-khoan', 'hamy.8a', 'dark', {}, upTo('thcs.c1.b3', 0));
    page.setDefaultTimeout(30_000);
    await limit(page, IPHONE);
    await page.goto(`${stage().origin}/hoc/thcs.c1.b3`);
    await ready(page);
  });

  test('không đủ bộ nhớ thật thì nói là thiếu bộ nhớ kèm mã lỗi, không đổ cho mạng', async () => {
    const page = await open('/tai-khoan', 'hamy.8a', 'dark', {}, allDone('hamy.8a'));
    await limit(page, 1);
    await page.goto(`${stage().origin}/playground/choi/race`);
    const said = await page.getByRole('alert').innerText({ timeout: 30_000 });
    assert.match(said, /thiếu bộ nhớ/);
    assert.match(said, /Mã lỗi: .*Out of memory/);
    assert.doesNotMatch(said, /mạng/);
  });
});
