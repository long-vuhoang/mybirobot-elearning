/** Học bài lý thuyết. Cần `npm run build` và `npm run build:review` trước. */
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import type { Step } from 'contracts';
import type { Page } from 'playwright-core';
import { describe, test } from 'node:test';
import { arrived, LESSONS_DIR, THEORY, before, button, pageOf, seriousIssues, stepsOf, withStage, entered, leave, onward } from './helpers.ts';

const { stage, open, checkQuiet } = withStage();

/** Học trọn một bài. act là cách bấm: chuột, chạm hoặc phím. */
async function learn(page: Page, steps: Step[], act: { press(name: string): Promise<void>; drag(value: number, step: Step): Promise<void> }): Promise<void> {
  for (const [i, step] of steps.entries()) {
    await page.getByRole('heading', { level: 1, name: step.title }).waitFor();
    await arrived(page);
    assert.equal(await button(page, 'Kiểm tra').isDisabled(), true, `${step.id}: Kiểm tra phải khóa khi chưa trả lời`);
    if ('min' in step.answer) await act.drag(step.answer.min, step); else await act.press(step.options![step.answer.choice]!);
    await act.press('Kiểm tra');
    await page.getByText('Đúng rồi').waitFor();
    await act.press(i === steps.length - 1 ? 'Hoàn thành bài' : 'Tiếp tục');
  }
  await onward(page, act.press);
}

describe('học trọn ba bài mẫu', { concurrency: true }, () => {
  for (const [id, student] of THEORY) {
    const steps = stepsOf(id);
    test(`${id} bằng chuột`, async () => {
      const page = await open(`/hoc/${id}`, student, 'dark', {}, before(id, 0));
      await learn(page, steps, {
        press: (name) => button(page, name).click(),
        async drag(value) {
          const slider = page.getByRole('slider'), box = (await slider.boundingBox())!;
          const [min, max, now] = await slider.evaluate((el: HTMLInputElement) => [+el.min, +el.max, +el.value]) as [number, number, number];
          const x = (v: number): number => box.x + 16 + ((v - min) / (max - min)) * (box.width - 32), y = box.y + box.height / 2;
          await page.mouse.move(x(now), y);
          await page.mouse.down();
          await page.mouse.move(x(value), y, { steps: 8 });
          await page.mouse.up();
        },
      });
      const lesson = await page.locator('[data-just-done]').textContent();
      assert.match(lesson!, /đã xong/);
      await page.context().close();
    });

    test(`${id} bằng bàn phím`, async () => {
      const page = await open(`/hoc/${id}`, student, 'dark', {}, before(id, 0));
      const tabTo = async (matches: () => Promise<boolean>): Promise<void> => { for (let i = 0; i < 25; i++) { if (await matches()) return; await page.keyboard.press('Tab'); } assert.fail('Tab 25 lần vẫn chưa tới'); };
      await learn(page, steps, {
        async press(name) { await tabTo(() => button(page, name).evaluate((el) => el === document.activeElement)); await page.keyboard.press('Enter'); },
        async drag(value) {
          const slider = page.getByRole('slider');
          await tabTo(() => slider.evaluate((el) => el === document.activeElement));
          for (let i = 0; i < 60 && Number(await slider.inputValue()) !== value; i++) await page.keyboard.press(Number(await slider.inputValue()) < value ? 'ArrowRight' : 'ArrowLeft');
        },
      });
      await page.context().close();
    });

    test(`${id} bằng cảm ứng trên máy tính bảng`, async () => {
      const page = await open(`/hoc/${id}`, student, 'light', { hasTouch: true, viewport: { width: 820, height: 1180 } }, before(id, 0));
      const touch = await page.context().newCDPSession(page);
      await learn(page, steps, {
        press: (name) => button(page, name).tap(),
        async drag(value) {
          const slider = page.getByRole('slider'), box = (await slider.boundingBox())!;
          const [min, max, now] = await slider.evaluate((el: HTMLInputElement) => [+el.min, +el.max, +el.value]) as [number, number, number];
          const at = (v: number) => [{ x: box.x + 16 + ((v - min) / (max - min)) * (box.width - 32), y: box.y + box.height / 2 }];
          await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(now) });
          for (let i = 1; i <= 8; i++) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(now + ((value - now) * i) / 8) });
          await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        },
      });
      await page.context().close();
    });
  }
});

test('sai thì được thử lại, thoát ra vào lại đúng bước đang dở', async () => {
  const page = await open('/', 'hamy.8a');
  await page.getByRole('link', { name: 'Học tiếp' }).first().click();
  await page.getByRole('slider').fill('35');
  await button(page, 'Kiểm tra').click();
  await page.getByText('Gần đúng rồi, thử lại nhé').waitFor();
  await button(page, 'Thử lại').click();
  assert.equal(await page.getByRole('slider').inputValue(), '35');
  await page.getByRole('slider').fill('25');
  await button(page, 'Kiểm tra').click();
  await button(page, 'Tiếp tục').click();
  await leave(page);
  await page.getByText('đang ở bước 4 trên 5').waitFor();
  await page.reload();
  await page.getByText('đang ở bước 4 trên 5').waitFor();
  // Câu kéo 15 XP, đã sai một lần nên còn một nửa.
  assert.deepEqual(await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('mybirobot.ban-duyet')!).learned['hamy.8a'].xp)), [8]);
  await page.context().close();
});

test('bóng đèn mở gợi ý; Em chưa biết thì sang câu sau, không có XP', async () => {
  const page = await open('/hoc/thcs.c2.b2', 'hamy.8a'), steps = stepsOf('thcs.c2.b2'), bulb = button(page, 'Xem gợi ý'), skip = button(page, 'Em chưa biết');
  await bulb.click();
  await page.getByText('Gợi ý', { exact: true }).waitFor();
  assert.equal(await skip.count(), 0, 'đang xem gợi ý thì đáy khung là dải gợi ý');
  await button(page, 'Thử lại').click();
  // Bấm liền tay ngay trong trang: vẫn chỉ bỏ qua một câu.
  await skip.evaluate((el: HTMLButtonElement) => { el.click(); el.click(); });
  await page.getByRole('heading', { name: steps[3]!.title }).waitFor();
  await arrived(page);
  await button(page, '4 N·m').click(); await button(page, 'Kiểm tra').click();
  assert.equal(await bulb.isDisabled(), true, 'đã đúng thì không còn gợi ý');
  await page.locator('.xp-count:not([data-counting])', { hasText: '10' }).waitFor();
  await button(page, 'Tiếp tục').click();
  await page.getByRole('heading', { name: steps[4]!.title }).waitFor();
  await arrived(page);
  await skip.click();
  // Bỏ hai câu, còn hai câu bắt buộc trả lời đúng: 20 trên 45, chưa tới một nửa.
  await page.getByRole('heading', { name: 'Còn 2 câu cần làm lại' }).waitFor();
  const { xp, attempts } = await page.evaluate(() => JSON.parse(localStorage.getItem('mybirobot.ban-duyet')!).learned['hamy.8a']);
  const skipped = attempts['thcs.c2.b2'].filter(({ answer }: { answer: number | null }) => answer === null).map(({ stepId }: { stepId: string }) => stepId);
  assert.deepEqual([Object.values(xp), skipped], [[10], [steps[2]!.id, steps[4]!.id]], 'chỉ câu trả lời đúng có XP, câu bỏ qua được ghi lại');
  await page.context().close();
});

test('câu bỏ qua không sáng vạch, tải lại vẫn vậy; chưa đủ điểm thì làm lại đúng những câu còn thiếu rồi mới mở bài sau', async () => {
  const page = await open('/hoc/thcs.c2.b2', 'hamy.8a', 'dark', {}, before('thcs.c2.b2', 0)), steps = stepsOf('thcs.c2.b2'), skip = button(page, 'Em chưa biết');
  const dots = (): Promise<(string | null)[]> => page.locator('.step-dots span').evaluateAll((all) => all.map((dot) => dot.getAttribute('data-state')));
  const at = async (i: number): Promise<void> => { await page.getByRole('heading', { level: 1, name: steps[i]!.title }).waitFor(); await arrived(page); };
  const solve = async (i: number): Promise<void> => { const step = steps[i]!; await at(i); if ('min' in step.answer) await page.getByRole('slider').fill(String(step.answer.min)); else await button(page, step.options![step.answer.choice]!).click(); await button(page, 'Kiểm tra').click(); await page.getByText('Đúng rồi').waitFor(); };
  await solve(0); await button(page, 'Tiếp tục').click();
  await at(1); await skip.click(); await at(2);
  assert.deepEqual(await dots(), ['done', 'skipped', 'current', 'later', 'later']);
  assert.equal(await page.locator('.step-dots').getAttribute('aria-valuenow'), '1');
  const color = (i: number): Promise<string> => page.locator('.step-dots span').nth(i).evaluate((dot) => getComputedStyle(dot).backgroundColor);
  assert.equal(await color(1), await color(4), 'câu bỏ qua trông như câu chưa tới');
  page.on('dialog', (box) => void box.accept());
  await page.reload(); await entered(page); await at(2);
  assert.deepEqual(await dots(), ['done', 'skipped', 'current', 'later', 'later']);
  await skip.click(); await at(3); await skip.click(); await solve(4); await button(page, 'Hoàn thành bài').click();
  await page.getByRole('heading', { name: 'Còn 3 câu cần làm lại' }).waitFor();
  assert.deepEqual(await seriousIssues(page), []);
  await button(page, 'Làm lại').click();
  for (const i of [1, 2, 3]) { await solve(i); await button(page, i === 3 ? 'Hoàn thành bài' : 'Tiếp tục').click(); }
  await onward(page);
  assert.match((await page.locator('[data-just-done]').textContent())!, /đã xong/);
  await page.context().close();
});
test('ôn lại bài đã xong thì số vẫn nhảy nhưng XP thật không đổi', async () => {
  const page = await open('/hoc/thcs.c2.b1', 'hamy.8a', 'dark', {}, before('thcs.c2.b2', 0)), [first] = stepsOf('thcs.c2.b1');
  await button(page, first!.options![(first!.answer as { choice: number }).choice]!).click(); await button(page, 'Kiểm tra').click();
  await page.locator('.xp-count:not([data-counting])', { hasText: '5' }).waitFor();
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('mybirobot.ban-duyet')!).learned['hamy.8a'].xp), {});
  await page.context().close();
});

describe('màn kết thúc', { concurrency: 3 }, () => {
  /** Mở màn kết thúc như vừa học xong bài. */
  const finish = async (state: object, ...options: [student?: 'hamy.8a' | 'quanghuy.11b', theme?: 'dark' | 'light', size?: { width: number; height: number }]): Promise<Page> => {
    const [student = 'hamy.8a', theme = 'dark', viewport = { width: 1280, height: 860 }] = options, page = await open('/', student, theme, { viewport });
    await page.evaluate((next) => { history.pushState(next, '', '/hoc/thcs.c2.b2/xong'.replace('thcs.c2.b2', next.id)); }, { ...state, id: student === 'hamy.8a' ? 'thcs.c2.b2' : 'thpt.c1.b1' });
    await page.locator('.finish').waitFor();
    return page;
  };
  test('XP chạy từ 0 lên từng 1, chạy xong mới hiện câu cổ vũ; Enter là đi tiếp; tải lại vẫn còn', async () => {
    const page = await finish({ gained: 25, first: true });
    const seen = await page.evaluate(async () => {
      // Ghi theo từng lần trang đổi, không theo khung hình: máy bận rớt một khung là tưởng thiếu số.
      const read = (): string => document.querySelector('.finish-xp b')!.textContent!, rows = [read()], began = performance.now(), watch = new MutationObserver(() => rows.push(read()));
      watch.observe(document.querySelector('.finish-xp')!, { childList: true, subtree: true, characterData: true });
      while (!document.querySelector('.finish-cheer[data-shown]') && performance.now() - began < 7000) await new Promise(requestAnimationFrame);
      watch.disconnect();
      return [...rows, read()];
    });
    assert.deepEqual([...new Set(seen)], Array.from({ length: 26 }, (_, i) => `+${i}`));
    assert.match((await page.locator('.finish-cheer').textContent())!, /!$/);
    await page.reload();
    await page.getByRole('heading', { name: 'Xong bài rồi!' }).waitFor();
    await page.keyboard.press('Enter');
    await page.waitForURL('**/lo-trinh');
    await page.context().close();
  });
  test('ôn lại thì báo đã có XP, xưng hô đúng cấp học; mở thẳng địa chỉ thì về Lộ trình', async () => {
    const page = await finish({ gained: 0, first: false }, 'quanghuy.11b');
    await page.getByRole('heading', { name: 'Ôn lại xong rồi!' }).waitFor();
    await page.getByText('Bạn đã có XP cho bài này rồi.').waitFor();
    assert.equal(await page.locator('.finish-xp').count(), 0);
    await page.context().close();
    const direct = await open('/hoc/thcs.c2.b2/xong', 'hamy.8a');
    await direct.waitForURL('**/lo-trinh');
    await direct.context().close();
  });
  test('bài đầu tiên trong ngày: chuỗi tăng 1, hôm nay sáng lên; bài sau trong ngày thì không hiện nữa', async () => {
    const page = await open('/hoc/thcs.c2.b2', 'hamy.8a'), today = page.locator('.finish-week [aria-current]');
    const last = async (): Promise<void> => { await page.getByRole('slider').fill('25'); await button(page, 'Kiểm tra').click(); await button(page, 'Tiếp tục').click(); await button(page, '4 N·m').click(); await button(page, 'Kiểm tra').click(); await button(page, 'Tiếp tục').click(); await button(page, 'Hông, đá chân trước sau').click(); await button(page, 'Kiểm tra').click(); await button(page, 'Hoàn thành bài').click(); };
    await last();
    await page.waitForURL('**/xong');
    const seen = await page.evaluate(async () => {
      const rows: string[] = [], frame = (): Promise<number> => new Promise(requestAnimationFrame), began = performance.now();
      [...document.querySelectorAll('button')].find((b) => b.textContent === 'Tiếp tục')!.click();
      while (performance.now() - began < 2500) { const days = document.querySelector('.finish-days')?.textContent, lit = document.querySelector('.finish-week [aria-current]')?.hasAttribute('data-lit'); if (days) rows.push(`${days}, ${lit ? 'sáng' : 'chưa sáng'}`); await frame(); }
      return [...new Set(rows)];
    });
    assert.deepEqual(seen, ['Chuỗi 2 ngày, chưa sáng', 'Chuỗi 3 ngày, sáng']);
    assert.equal(await page.locator('.finish-week [data-lit]').count(), 3);
    await page.getByRole('heading', { name: 'Chuỗi 3 ngày' }).waitFor();
    await page.reload();
    await today.waitFor();
    await button(page, 'Tiếp tục').click();
    await page.locator('.climb, .path').first().waitFor();
    if (await page.locator('.climb').count()) await button(page, 'Tiếp tục').click();
    await page.waitForURL('**/lo-trinh');
    await page.evaluate(() => { history.pushState({ gained: 0, first: false }, '', '/hoc/thcs.c2.b2/xong'); });
    await button(page, 'Tiếp tục').click();
    await page.waitForURL('**/lo-trinh');
    await page.context().close();
  });
  test('màn chuỗi ngày: nút nằm trong màn, không tràn ngang, axe không báo lỗi', async () => {
    for (const theme of ['dark', 'light'] as const) {
      const page = await finish({ gained: 10, first: true, after: 'streak' }, 'hamy.8a', theme, { width: 1366, height: 650 });
      await page.locator('.finish-flame[data-lit]').waitFor();
      await page.waitForTimeout(700);
      assert.deepEqual(await seriousIssues(page), []);
      for (const size of ['normal', 'large']) for (const [width, height] of [[1366, 650], [820, 1180], [390, 700]] as const) {
        await page.evaluate((text) => { document.documentElement.dataset.text = text; }, size);
        await page.setViewportSize({ width, height });
        const box = (await button(page, 'Tiếp tục').boundingBox())!;
        assert.ok(box.y + box.height <= height && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('.finish-week')!.getBoundingClientRect().right <= innerWidth), `${width} × ${height}, cỡ ${size}`);
      }
      await page.context().close();
    }
  });
  /** Tuần này được xp, trong đó gained là của bài vừa xong. */
  const climb = async (xp: number, gained: number, theme: 'dark' | 'light' = 'dark', motion: 'reduce' | 'no-preference' = 'no-preference', extra: object = {}): Promise<Page> => {
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }), page = await open('/', 'hamy.8a', theme, { viewport: { width: 1366, height: 650 }, reducedMotion: motion }, { ...before('thcs.c2.b3', 0), xp: { [today]: xp } });
    await page.evaluate((state) => { history.pushState(state, '', '/hoc/thcs.c2.b2/xong'); }, { gained, first: true, ...extra });
    await page.locator('.finish').waitFor();
    return page;
  };
  test('lên hạng: dòng của mình trượt từng bậc từ hạng cũ tới hạng thật, khung nhìn luôn giữ nó trong tầm mắt', async () => {
    const page = await climb(230, 180);
    // Bảng xếp hạng tải xong trong lúc XP còn đang chạy.
    await page.waitForTimeout(500);
    const seen = await page.evaluate(async () => {
      const rows: { rank: number; xp: number; inside: boolean }[] = [], frame = (): Promise<number> => new Promise(requestAnimationFrame), began = performance.now();
      [...document.querySelectorAll('button')].find((b) => b.textContent === 'Tiếp tục')!.click();
      while (performance.now() - began < 5500) {
        const mine = document.querySelector('.climb [data-me]');
        if (mine) { const box = mine.getBoundingClientRect(), view = document.querySelector('.climb')!.getBoundingClientRect(); rows.push({ rank: Number(mine.getAttribute('data-rank')), xp: Number(mine.querySelector('.rank-xp')!.childNodes[0]!.textContent), inside: box.top >= view.top - 1 && box.bottom <= view.bottom + 1 }); }
        await frame();
      }
      return { ranks: [...new Set(rows.map(({ rank }) => rank))], xps: [...new Set(rows.map(({ xp }) => xp))], inside: rows.every(({ inside }) => inside) };
    });
    assert.ok(seen.ranks.length > 5, `chỉ thấy ${seen.ranks}`);
    assert.deepEqual(seen.ranks, [...seen.ranks].sort((a, b) => b - a), 'hạng chỉ đi lên');
    assert.deepEqual([seen.ranks.at(-1), seen.xps[0], seen.xps.at(-1), seen.inside], [1, 50, 230, true]);
    await page.getByRole('heading', { name: 'Lên hạng 1!' }).waitFor();
    await page.getByText('Em rất cừ, tiếp tục cố gắng nhé!').waitFor();
    await button(page, 'Tiếp tục').click();
    await page.waitForURL('**/lo-trinh');
    await page.context().close();
  });
  test('tới hạng mới: pháo giấy, hào quang vàng rồi tắt hẳn, câu cổ vũ chỉ hiện lúc này', async () => {
    const page = await climb(230, 180), halo = page.locator('.climb-halo');
    await page.waitForTimeout(500);
    const early = await page.evaluate(async () => {
      const frame = (): Promise<number> => new Promise(requestAnimationFrame);
      [...document.querySelectorAll('button')].find((b) => b.textContent === 'Tiếp tục')!.click();
      while (!document.querySelector('.climb')) await frame();
      return [document.querySelector('.finish-cheer')!.textContent, document.querySelectorAll('.climb-halo, .confetti').length];
    });
    assert.deepEqual(early, ['', 0], 'chưa tới nơi thì chưa ăn mừng');
    await halo.waitFor({ state: 'attached' });
    assert.equal(await page.locator('.confetti').count(), 1);
    assert.equal(await page.locator('.climb [data-me]').getAttribute('data-rank'), '1');
    await page.getByText('Em rất cừ, tiếp tục cố gắng nhé!').waitFor();
    await halo.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((shine) => shine.finished)));
    assert.equal(await halo.evaluate((el) => getComputedStyle(el).opacity), '0', 'hào quang tắt hẳn');
    await page.locator('.confetti').waitFor({ state: 'detached' });
    await page.context().close();
  });
  test('không vượt ai thì về thẳng Lộ trình; Bớt chuyển động thì hiện ngay hạng mới; tải lại vẫn còn', async () => {
    const same = await climb(900, 10);
    await same.waitForTimeout(500);
    await button(same, 'Tiếp tục').click();
    await same.waitForURL('**/lo-trinh');
    assert.equal(await same.locator('.climb').count(), 0);
    await same.context().close();
    const still = await climb(230, 180, 'dark', 'reduce', { after: 'climb' });
    await still.locator('.climb [data-me][data-rank="1"]').waitFor();
    await still.getByText('Em rất cừ, tiếp tục cố gắng nhé!').waitFor();
    assert.equal(await still.locator('.climb-halo, .confetti').count(), 0);
    await still.reload();
    await still.getByRole('heading', { name: 'Lên hạng 1!' }).waitFor();
    await still.context().close();
  });
  test('màn lên hạng: nút nằm trong màn, không tràn ngang, axe không báo lỗi', async () => {
    for (const theme of ['dark', 'light'] as const) {
      const page = await climb(230, 180, theme, 'reduce', { after: 'climb' });
      await page.locator('.climb').waitFor();
      assert.deepEqual(await seriousIssues(page), []);
      for (const size of ['normal', 'large']) for (const [width, height] of [[1366, 650], [820, 1180], [390, 700]] as const) {
        await page.evaluate((text) => { document.documentElement.dataset.text = text; }, size);
        await page.setViewportSize({ width, height });
        const box = (await button(page, 'Tiếp tục').boundingBox())!;
        assert.ok(box.y + box.height <= height && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width} × ${height}, cỡ ${size}`);
      }
      await page.context().close();
    }
  });
  test('nút luôn nằm trong màn, không tràn ngang, axe không báo lỗi', async () => {
    for (const theme of ['dark', 'light'] as const) {
      const page = await finish({ gained: 60, first: true }, 'hamy.8a', theme, { width: 1366, height: 650 });
      await page.locator('.finish-cheer[data-shown]').waitFor();
      await page.waitForTimeout(400);
      assert.deepEqual(await seriousIssues(page), []);
      for (const size of ['normal', 'large']) for (const [width, height] of [[1366, 650], [820, 1180], [390, 700]] as const) {
        await page.evaluate((text) => { document.documentElement.dataset.text = text; }, size);
        await page.setViewportSize({ width, height });
        const box = (await button(page, 'Tiếp tục').boundingBox())!;
        assert.ok(box.y + box.height <= height && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width} × ${height}, cỡ ${size}`);
      }
      await page.context().close();
    }
  });
});

/** Những phần của bài nằm dưới số XP ở góc màn. */
const underXp = (page: Page): Promise<string[]> => page.evaluate(() => {
  const xp = document.querySelector('.xp-count')?.getBoundingClientRect();
  return xp ? [...document.querySelectorAll('.player-step h1, .player-step p, .player-step button, .player-step svg, .player-step img')].filter((part) => { const box = part.getBoundingClientRect(); return box.right > xp.left && box.left < xp.right && box.bottom > xp.top && box.top < xp.bottom; }).map((part) => `${part.tagName} ${part.textContent!.slice(0, 30)}`) : [];
});

describe('mọi bài lý thuyết: học hết được, laptop 1366 × 650 không phải cuộn, điện thoại không tràn ngang, axe không báo lỗi', { concurrency: 8 }, () => {
  for (const file of readdirSync(LESSONS_DIR)) {
    const id = file.replace('.json', ''), student = THEORY.find(([sample]) => sample.split('.')[0] === id.split('.')[0])![1];
    test(id, async () => {
      const page = await open(`/hoc/${id}`, student, id.length % 2 || id.endsWith('b2') ? 'light' : 'dark', { viewport: { width: 1366, height: 650 }, reducedMotion: 'reduce' }, before(id, 0)), steps = stepsOf(id);
      assert.equal(await page.getByRole('button', { name: id.startsWith('thpt') ? 'Mình chưa biết' : 'Em chưa biết', exact: true }).count(), 1);
      for (const [i, step] of steps.entries()) {
        await page.getByRole('heading', { level: 1, name: step.title }).waitFor();
        await page.waitForFunction(() => [...document.querySelectorAll('img')].every((img) => img.complete || getComputedStyle(img).display === 'none'));
        const hidden = await page.locator('.player-scroll').evaluate((el) => el.scrollHeight - el.clientHeight);
        assert.ok(hidden <= 0, `bước ${i + 1} khuất ${hidden} px`);
        assert.deepEqual(await seriousIssues(page), [], `bước ${i + 1}`);
        assert.deepEqual(await underXp(page), [], `bước ${i + 1}: số XP đè lên bài`);
        await page.setViewportSize({ width: 390, height: 800 });
        assert.ok(await page.locator('.player-scroll').evaluate((el) => el.scrollWidth <= el.clientWidth), `bước ${i + 1} tràn ngang ở 390 px`);
        assert.deepEqual(await underXp(page), [], `bước ${i + 1}: số XP đè lên bài ở 390 px`);
        await page.setViewportSize({ width: 1366, height: 650 });
        if ('min' in step.answer) await page.getByRole('slider').fill(String(step.answer.min)); else await button(page, step.options![step.answer.choice]!).click();
        await button(page, 'Kiểm tra').click();
        await page.getByText('Đúng rồi').waitFor();
        await button(page, i === steps.length - 1 ? 'Hoàn thành bài' : 'Tiếp tục').click();
      }
      await onward(page);
      await page.context().close();
    });
  }
});

test('trả lời đúng thì có tiếng và chuỗi ngày học dài thêm, xong bài có pháo giấy một lần', async () => {
  const page = await pageOf(stage(), 'hamy.8a');
  // Nhận ra từng tiếng qua nốt hoặc độ dài đặc trưng của nó.
  await page.addInitScript(() => {
    const heard: string[] = [], tone = OscillatorNode.prototype.start, noise = AudioBufferSourceNode.prototype.start;
    (globalThis as any).heard = heard;
    OscillatorNode.prototype.start = function (...args) { const name = ({ 1318.5: 'chuông', 380: 'bụp' } as Record<number, string>)[this.frequency.value]; if (name) heard.push(name); return tone.apply(this, args); };
    AudioBufferSourceNode.prototype.start = function (...args) { const ms = Math.round(this.buffer!.duration * 1000), name = ({ 18: 'tạch', 170: 'búng' } as Record<number, string>)[ms]; if (name) heard.push(name); return noise.apply(this, args); };
  });
  const heard = (): Promise<string[]> => page.evaluate(() => (globalThis as any).heard.splice(0) as string[]);
  await page.goto(stage().origin);
  await page.getByText('Chuỗi 2 ngày').waitFor();
  await page.getByRole('link', { name: 'Học tiếp' }).first().click();
  await page.getByRole('slider').waitFor();
  assert.deepEqual(await heard(), ['búng'], 'vào bài: tiếng búng tay');
  await page.getByRole('slider').fill('35');
  await button(page, 'Kiểm tra').click();
  assert.deepEqual(await heard(), ['bụp'], 'sai: chỉ có tiếng bụp, nút Kiểm tra không kêu');
  await button(page, 'Thử lại').click();
  await page.getByRole('slider').fill('25');
  await button(page, 'Kiểm tra').click();
  assert.deepEqual(await heard(), ['chuông'], 'đúng: chỉ có chuông');
  await button(page, 'Tiếp tục').click();
  assert.deepEqual(await heard(), ['búng'], 'Tiếp tục: tiếng búng tay');
  await button(page, 'Xem gợi ý').click();
  assert.deepEqual(await heard(), [], 'gợi ý: không có tiếng');
  await button(page, 'Thử lại').click();
  await button(page, '4 N·m').click();
  assert.deepEqual(await heard(), ['tạch'], 'chọn đáp án: một tiếng tạch');
  await button(page, 'Kiểm tra').click(); await heard();
  await button(page, '4 N·m').click();
  assert.deepEqual(await heard(), [], 'đã đúng rồi thì bấm lại lựa chọn không kêu');
  await button(page, 'Tiếp tục').click();
  await button(page, 'Hông, đá chân trước sau').click(); await button(page, 'Kiểm tra').click(); await button(page, 'Hoàn thành bài').click(); await onward(page);
  await page.locator('.confetti').waitFor({ state: 'attached' });
  await page.getByRole('link', { name: 'Chuỗi 3 ngày' }).waitFor();
  await page.locator('.confetti').waitFor({ state: 'detached' });
  await page.reload();
  await page.getByRole('link', { name: 'Chuỗi 3 ngày' }).waitFor();
  assert.equal(await page.locator('.confetti').count(), 0);
  await page.context().close();
});

describe('XP nhảy số trong bài', { concurrency: 3 }, () => {
  /** Ghi lại mọi số đã hiện ở góc màn và đếm tiếng domino, nhận ra qua mẫu ồn dài 12 ms của nó. */
  const watch = (page: Page): Promise<unknown> => page.addInitScript(() => {
    const seen: number[] = [], start = AudioBufferSourceNode.prototype.start;
    Object.assign(globalThis, { seen, clicks: 0 });
    AudioBufferSourceNode.prototype.start = function (...args) { if (Math.round(this.buffer!.duration * 1000) === 12) (globalThis as any).clicks++; return start.apply(this, args); };
    new MutationObserver(() => { const now = Number(document.querySelector('.xp-count b')?.textContent ?? 0); if (now && now !== seen.at(-1)) seen.push(now); }).observe(document, { childList: true, subtree: true, characterData: true });
  });
  const seen = (page: Page): Promise<number[]> => page.evaluate(() => (globalThis as any).seen as number[]), clicks = (page: Page): Promise<number> => page.evaluate(() => (globalThis as any).clicks as number);
  const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1), reached = (page: Page, n: number): Promise<void> => page.locator('.xp-count:not([data-counting])', { hasText: String(n) }).waitFor();
  const enter = async (motion: 'full' | 'reduced', sound: 'on' | 'off'): Promise<Page> => {
    const page = await pageOf(stage(), 'hamy.8a');
    await watch(page);
    await page.addInitScript((change) => { const key = 'mybirobot.ban-duyet', saved = JSON.parse(localStorage.getItem(key)!); Object.assign(saved.settings['hamy.8a'], change); localStorage.setItem(key, JSON.stringify(saved)); }, { motion, sound });
    await page.goto(`${stage().origin}/hoc/thcs.c2.b2`);
    await entered(page);
    return page;
  };
  test('tăng từng 1 kèm tiếng domino, sang câu mới vẫn chạy tiếp; sai rồi mới đúng thì được một nửa', async () => {
    const page = await enter('full', 'on'), steps = stepsOf('thcs.c2.b2');
    assert.equal(await page.locator('.xp-count').count(), 0, 'chưa có XP thì góc màn để trống');
    await page.getByRole('slider').fill('25'); await button(page, 'Kiểm tra').click();
    // Bấm và đo ngay trong trang: gọi từ ngoài vào thì lúc máy bận, số đã chạy xong trước khi lệnh bấm tới nơi.
    const atNewStep = await page.evaluate(async () => {
      const title = document.querySelector('h1')!.textContent, frame = (): Promise<number> => new Promise(requestAnimationFrame);
      while (!document.querySelector('.xp-count')) await frame();
      [...document.querySelectorAll('button')].find((b) => b.textContent === 'Tiếp tục')!.click();
      while (document.querySelector('h1')!.textContent === title) await frame();
      return Number(document.querySelector('.xp-count b')!.textContent);
    });
    assert.ok(atNewStep < 15, `câu mới đã hiện mà số vẫn đang chạy, lúc đó là ${atNewStep}`);
    await page.getByRole('heading', { name: steps[3]!.title }).waitFor();
    await reached(page, 15);
    assert.deepEqual(await seen(page), upTo(15));
    await arrived(page);
    await button(page, steps[3]!.options!.find((_, i) => 'choice' in steps[3]!.answer && i !== steps[3]!.answer.choice)!).click(); await button(page, 'Kiểm tra').click();
    await page.waitForTimeout(700);
    assert.equal((await seen(page)).at(-1), 15, 'trả lời sai thì số đứng yên');
    await button(page, 'Thử lại').click(); await button(page, '4 N·m').click(); await button(page, 'Kiểm tra').click();
    await reached(page, 20);
    assert.deepEqual([await seen(page), await clicks(page)], [upTo(20), 20]);
    await page.getByRole('status').getByText('Được 20 XP từ lúc mở bài').waitFor({ state: 'attached' });
    assert.deepEqual(await seriousIssues(page), []);
    await page.context().close();
  });
  test('Bớt chuyển động thì hiện ngay số cuối; tắt âm thanh thì không có tiếng', async () => {
    for (const [sound, heard] of [['on', 1], ['off', 0]] as const) {
      const page = await enter('reduced', sound);
      await page.getByRole('slider').fill('25'); await button(page, 'Kiểm tra').click();
      await reached(page, 15);
      assert.deepEqual([await seen(page), await clicks(page)], [[15], heard]);
      await page.context().close();
    }
  });
});

test('đúng thì viền xanh bao quanh bài, sai và xin gợi ý thì không; rê chuột vào nút thì nút đổi', async () => {
  const page = await open('/hoc/thcs.c2.b2', 'hamy.8a'), frame = page.locator('.player-frame'), check = button(page, 'Kiểm tra'), hint = button(page, 'Em chưa biết');
  const look = (of: typeof frame): Promise<{ border: string; back: string; lift: string }> => of.evaluate((el) => { const { borderTopColor, backgroundColor, transform } = getComputedStyle(el); return { border: borderTopColor, back: backgroundColor, lift: transform }; });
  const settled = (): Promise<void> => page.waitForTimeout(350), plain = await look(frame), idle = await look(hint);
  assert.equal(await check.isDisabled(), true);
  await check.hover({ force: true }); await settled();
  assert.equal((await look(check)).lift, 'none', 'nút đang khóa thì không nhấc lên');
  await hint.hover(); await settled();
  const over = await look(hint);
  assert.notEqual(over.border, idle.border); assert.notEqual(over.back, idle.back); assert.notEqual(over.lift, 'none');
  await page.getByRole('slider').fill('35');
  const before = await look(check);
  await check.hover(); await settled();
  assert.notEqual((await look(check)).back, before.back);
  await check.click(); await settled();
  assert.equal((await look(frame)).border, plain.border, 'sai thì khung giữ nguyên');
  await button(page, 'Thử lại').click(); await button(page, 'Xem gợi ý').click(); await settled();
  assert.equal((await look(frame)).border, plain.border);
  await button(page, 'Thử lại').click();
  await page.getByRole('slider').fill('25'); await check.click(); await settled();
  assert.notEqual((await look(frame)).border, plain.border);
  await button(page, 'Tiếp tục').click(); await page.locator('.player:not([data-correct])').waitFor(); await settled();
  assert.equal((await look(frame)).border, plain.border, 'sang câu mới thì viền trở lại như cũ');
  await page.context().close();
});

test('chuyển câu: câu cũ còn đó tới khi tiếng búng tay dứt, rồi câu mới trượt từ bên phải vào, bấm liền tay không nhảy hai câu', async () => {
  const page = await open('/hoc/thcs.c2.b2', 'hamy.8a'), titles = stepsOf('thcs.c2.b2').map(({ title }) => title), at = 2;
  await page.getByRole('slider').fill('25'); await button(page, 'Kiểm tra').click(); await page.waitForTimeout(400);
  const seen = await page.evaluate(async () => {
    const next = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Tiếp tục')!, rows: { ms: number; title: string; x: number; wide: number }[] = [], began = performance.now(), rest = document.querySelector('h1')!.getBoundingClientRect().x;
    next.click(); next.click();
    while (performance.now() - began < 1300) { const h1 = document.querySelector('h1')!, box = document.querySelector('.player-scroll')!; rows.push({ ms: performance.now() - began, title: h1.textContent!, x: h1.getBoundingClientRect().x - rest, wide: box.scrollLeft }); await new Promise(requestAnimationFrame); }
    return rows;
  });
  const fresh = seen.filter(({ title }) => title === titles[at + 1]);
  assert.ok(fresh[0]!.ms > 180, `câu mới hiện sau ${fresh[0]!.ms} ms, tiếng búng tay dài 180 ms`);
  assert.ok(fresh[0]!.x > 200, 'vào từ bên phải');
  assert.ok(Math.abs(fresh.at(-1)!.x) < 1, 'dừng đúng chỗ');
  assert.ok(seen.every(({ wide }) => wide === 0), 'khung không bị cuộn ngang');
  assert.equal(seen.at(-1)!.title, titles[at + 1]);
  assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'H1', 'học bằng bàn phím vẫn về đầu câu');
  await page.context().close();
});

describe('vào bài', { concurrency: 3 }, () => {
  /** Đếm tiếng búng tay, nhận ra qua mẫu ồn dài 170 ms của nó. */
  const listen = (page: Page): Promise<unknown> => page.addInitScript(() => { const start = AudioBufferSourceNode.prototype.start; (globalThis as any).snaps = 0; AudioBufferSourceNode.prototype.start = function (...args) { if (Math.round(this.buffer!.duration * 1000) === 170) (globalThis as any).snaps++; return start.apply(this, args); }; });
  const snaps = (page: Page): Promise<number> => page.evaluate(() => (globalThis as any).snaps as number);

  test('thanh tải chạy đủ một nhịp, phủ kín màn kể cả bài ghép khối, rồi mới mở bài; bấm vào thì có tiếng búng tay', async () => {
    const page = await pageOf(stage(), 'minhan.5a', 'dark', {}, before('lop5.c4.b2', 0));
    await listen(page);
    await page.goto(`${stage().origin}/lo-trinh`);
    await page.getByRole('link', { name: 'Học tiếp' }).click();
    const began = Date.now(), bar = page.getByRole('progressbar', { name: 'Đang mở bài Đi tới lá cờ' });
    await bar.waitFor();
    assert.equal(await snaps(page), 1);
    const filled = (): Promise<number> => page.locator('.entry-fill').evaluate((fill) => fill.getBoundingClientRect().width / fill.parentElement!.getBoundingClientRect().width), early = await filled();
    await page.locator('.blocklyFlyout').waitFor({ state: 'attached' });
    const covered = await page.evaluate(() => { const spots: boolean[] = []; for (let x = 20; x < innerWidth; x += 60) for (let y = 20; y < innerHeight; y += 60) spots.push(!!document.elementFromPoint(x, y)?.closest('.entry')); return spots.every(Boolean); });
    if (await bar.count()) { assert.ok(covered, 'không có gì của bài nổi lên trên màn tải'); assert.ok(await filled() > early, 'thanh dài dần'); }
    await entered(page);
    assert.ok(Date.now() - began >= 1000, 'chạy đủ một nhịp');
    assert.equal(await page.locator('.entry').count(), 0);
    await button(page, 'Làm lại').waitFor();
    await page.context().close();
  });
  test('học lại, tải lại trang và gõ thẳng địa chỉ đều có thanh tải; gõ địa chỉ thì không có tiếng', async () => {
    const page = await pageOf(stage(), 'hamy.8a', 'light', {}, before('thcs.c2.b3', 0)), bar = page.getByRole('progressbar', { name: /^Đang mở bài/ });
    await listen(page);
    await page.goto(`${stage().origin}/hoc/thcs.c2.b2`);
    // Để yên trang. Lệnh chờ của Playwright chạy mã với tư cách người dùng, trình duyệt sẽ tưởng là đã có cú bấm.
    await new Promise((resolve) => setTimeout(resolve, 2500));
    assert.equal(await snaps(page), 0);
    await entered(page);
    await page.reload(); await bar.waitFor(); await entered(page);
    await leave(page);
    await page.getByRole('button', { name: /^Lực làm quay/ }).click();
    const quiet = await snaps(page);
    await page.getByRole('link', { name: 'Ôn lại' }).click();
    await bar.waitFor();
    assert.equal(await snaps(page), quiet + 1, 'bấm Ôn lại thì kêu đúng một tiếng');
    await entered(page);
    await page.context().close();
  });
  test('Bớt chuyển động: tải xong là vào ngay. Tắt âm thanh: không có tiếng', async () => {
    const page = await pageOf(stage(), 'hamy.8a', 'dark', { reducedMotion: 'reduce' });
    await listen(page);
    await page.goto(`${stage().origin}/tai-khoan`);
    await page.getByRole('tab', { name: 'Màn hình học' }).click();
    await page.getByRole('group', { name: 'Âm thanh' }).getByRole('button', { name: 'Tắt' }).click();
    await page.getByRole('link', { name: 'Lộ trình' }).click();
    await page.getByRole('link', { name: 'Học tiếp' }).click();
    const began = Date.now();
    await entered(page);
    assert.ok(Date.now() - began < 900, `mất ${Date.now() - began} ms`);
    assert.equal(await snaps(page), 0);
    await page.context().close();
  });
});

describe('hỏi trước khi thoát', { concurrency: 3 }, () => {
  const exit = (page: Page) => page.getByRole('button', { name: 'Thoát khỏi bài' }), dialog = (page: Page) => page.getByRole('dialog', { name: 'Thoát khỏi bài học?' });
  test('bấm X thì hỏi: ở lại bằng nút, phím Esc, bấm ra ngoài; thoát rồi vào lại đúng câu đang dở', async () => {
    const page = await open('/hoc/thcs.c2.b2', 'hamy.8a', 'light', {}, before('thcs.c2.b2', 2)), title = stepsOf('thcs.c2.b2')[2]!.title;
    await exit(page).click();
    await dialog(page).getByText('Em đang học dở. Lần sau vào lại sẽ tiếp tục từ đúng câu này.').waitFor();
    await dialog(page).evaluate((box) => Promise.all(box.getAnimations().map((moving) => moving.finished)));
    assert.deepEqual(await seriousIssues(page), []);
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Học tiếp', 'lỡ bấm Enter thì ở lại');
    await page.keyboard.press('Enter');
    assert.equal(await dialog(page).count(), 0);
    await exit(page).click(); await page.keyboard.press('Escape');
    assert.equal(await dialog(page).count(), 0);
    await exit(page).click(); await page.mouse.click(5, 5);
    await dialog(page).waitFor({ state: 'detached' });
    assert.match(page.url(), /\/hoc\/thcs\.c2\.b2$/);
    await page.getByRole('heading', { name: title }).waitFor();
    await leave(page);
    await page.waitForURL('**/lo-trinh');
    await page.getByRole('link', { name: 'Học tiếp' }).click();
    await page.getByRole('heading', { name: title }).waitFor();
    await page.context().close();
  });
  test('tải lại trang giữa bài thì trình duyệt hỏi: chọn ở lại thì còn nguyên; ngoài bài học thì không hỏi', async () => {
    const page = await open('/hoc/thcs.c2.b2', 'hamy.8a'), asked: string[] = [];
    await page.getByRole('slider').fill('25');
    let answer: 'dismiss' | 'accept' = 'dismiss';
    page.on('dialog', (box) => { asked.push(box.type()); void box[answer](); });
    await page.evaluate(() => { setTimeout(() => location.reload()); });
    await page.waitForTimeout(700);
    assert.deepEqual(asked, ['beforeunload']);
    assert.equal(await page.getByRole('slider').inputValue(), '25', 'ở lại thì bài còn nguyên');
    answer = 'accept';
    await page.reload();
    assert.deepEqual(asked, ['beforeunload', 'beforeunload']);
    await entered(page);
    await leave(page);
    await page.waitForURL('**/lo-trinh');
    await page.reload();
    await page.getByRole('link', { name: 'Học tiếp' }).waitFor();
    assert.equal(asked.length, 2, 'ở Lộ trình thì tải lại không hỏi');
    await page.context().close();
  });
  test('nút Quay lại của trình duyệt cũng hỏi: ở lại thì bài còn nguyên, thoát rồi thì Quay lại không rơi vào bài nữa', async () => {
    const page = await open('/', 'hamy.8a'), back = (): Promise<void> => page.evaluate(() => { history.back(); });
    await page.getByRole('link', { name: 'Học tiếp' }).first().click();
    await entered(page);
    await page.getByRole('slider').fill('25');
    for (let i = 0; i < 2; i++) {
      await back();
      await dialog(page).waitFor();
      await dialog(page).getByRole('button', { name: 'Học tiếp' }).click();
      assert.equal(await page.getByRole('slider').inputValue(), '25', 'ở lại thì bài còn nguyên');
    }
    await button(page, 'Kiểm tra').click(); await button(page, 'Tiếp tục').click();
    await page.getByRole('heading', { name: stepsOf('thcs.c2.b2')[3]!.title }).waitFor();
    await back();
    await dialog(page).getByRole('button', { name: 'Thoát', exact: true }).click();
    await page.waitForURL('**/lo-trinh');
    await back();
    await page.getByRole('heading', { name: 'Chào Hà My' }).waitFor();
    assert.equal(await dialog(page).count(), 0);
    await page.context().close();
  });
  test('học xong rồi bấm Quay lại ở Lộ trình thì không bị hỏi ở đó', async () => {
    const page = await open('/hoc/thcs.c2.b2', 'hamy.8a', 'dark', { reducedMotion: 'reduce' }, before('thcs.c2.b2', 4));
    await button(page, stepsOf('thcs.c2.b2')[4]!.options![0]!).click(); await button(page, 'Kiểm tra').click(); await button(page, 'Hoàn thành bài').click();
    await onward(page);
    assert.equal(await dialog(page).count(), 0);
    await page.getByRole('link', { name: 'Trang chủ', exact: true }).click();
    await page.evaluate(() => { history.back(); });
    await page.waitForURL('**/lo-trinh');
    assert.equal(await dialog(page).count(), 0);
    await page.context().close();
  });
  test('phòng thực hành và bài ôn lại nói đúng chuyện gì xảy ra; học xong thì không hỏi', async () => {
    const lab = await open('/hoc/thpt.c4.b3', 'quanghuy.11b', 'dark', {}, before('thpt.c4.b3', 0));
    await exit(lab).click();
    await dialog(lab).getByText('Phần bạn đang làm được giữ lại cho tới khi đóng trình duyệt.').waitFor();
    await lab.context().close();
    const again = await open('/hoc/thcs.c2.b1', 'hamy.8a', 'dark', {}, before('thcs.c2.b2', 0));
    await exit(again).click();
    await dialog(again).getByText('Em đang ôn lại bài đã xong.').waitFor();
    for (const width of [390, 820]) { await again.setViewportSize({ width, height: 700 }); const box = (await dialog(again).boundingBox())!; assert.ok(box.x >= 0 && box.x + box.width <= width, `hộp hỏi lọt trong ${width} px`); }
    await again.context().close();
  });
});

test('để web mở qua nửa đêm thì chuỗi ngày học vẫn theo ngày mới', async () => {
  const page = await pageOf(stage(), 'hamy.8a'), at = (time: string) => page.clock.setFixedTime(new Date(`${time}+07:00`));
  await at('2027-03-01T23:50:00');
  await page.goto(stage().origin);
  await page.getByRole('link', { name: 'Học tiếp' }).first().click();
  await page.getByRole('slider').fill('25');
  await button(page, 'Kiểm tra').click();
  await page.getByText('Đúng rồi').waitFor();
  // Chờ lượt trả lời ngày cũ lưu xong đã, API giả trả lời chậm 120 ms.
  await page.waitForTimeout(400);
  // Sang ngày mới giữa bài. Lưu bước đang dở không được làm tiến độ cũ trông như mới.
  await at('2027-03-02T00:10:00');
  await button(page, 'Tiếp tục').click();
  await button(page, '4 N·m').click(); await button(page, 'Kiểm tra').click();
  await page.getByText('Đúng rồi').waitFor();
  await leave(page);
  await page.getByRole('link', { name: 'Chuỗi 4 ngày' }).click();
  await page.getByText('Hôm nay đã học').waitFor();
  // Sáng hôm sau mở lại máy, trang vẫn đứng ở Trang chủ.
  await at('2027-03-03T07:00:00');
  await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));
  await page.getByText('Hôm nay đã học').waitFor({ state: 'detached' });
  await page.getByRole('link', { name: 'Chuỗi 4 ngày' }).waitFor();
  await page.context().close();
});

test('tắt âm thanh thì không kêu, bật Bớt chuyển động thì không có pháo giấy', async () => {
  const page = await open('/tai-khoan', 'hamy.8a');
  await page.getByRole('tab', { name: 'Màn hình học' }).click();
  await page.getByRole('group', { name: 'Âm thanh' }).getByRole('button', { name: 'Tắt' }).click();
  await page.getByRole('group', { name: 'Chuyển động' }).getByRole('button', { name: 'Bớt' }).click();
  await page.waitForTimeout(200);
  await page.addInitScript(() => { (globalThis as any).AudioContext = class { constructor() { throw new Error('không được phát tiếng'); } }; (globalThis as any).made = 0; const make = document.createElement.bind(document); document.createElement = ((tag: string, o?: any) => { const el = make(tag, o); if (tag === 'i') (globalThis as any).made++; return el; }) as any; });
  await page.goto(`${stage().origin}/hoc/thcs.c2.b2`);
  await page.getByRole('slider').fill('25');
  await button(page, 'Kiểm tra').click(); await button(page, 'Tiếp tục').click();
  await button(page, '4 N·m').click(); await button(page, 'Kiểm tra').click(); await button(page, 'Tiếp tục').click();
  await button(page, 'Hông, đá chân trước sau').click(); await button(page, 'Kiểm tra').click(); await button(page, 'Hoàn thành bài').click(); await onward(page);
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.confetti').count(), 0);
  await page.context().close();
});

checkQuiet();
