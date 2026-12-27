/** Đo độ mượt của bản duyệt trên máy giả lập yếu. Chạy: node apps/web/tests/smooth.ts [hệ số làm chậm CPU]. */
import type { Page } from 'playwright-core';
import { before, openStage, pageOf } from './helpers.ts';

const SLOWDOWN = Number(process.argv[2] ?? 6);
const stage = await openStage('dist-duyet');

async function frames(page: Page, name: string, act: () => Promise<void>): Promise<void> {
  await page.evaluate(() => {
    const times: number[] = [], long: number[] = [];
    const observer = new PerformanceObserver((list) => long.push(...list.getEntries().map((e) => e.duration)));
    observer.observe({ type: 'longtask' });
    const tick = (now: number): void => { times.push(now); if ((globalThis as any).measuring) requestAnimationFrame(tick); };
    Object.assign(globalThis, { measuring: true, result: () => ({ times, long }) });
    requestAnimationFrame(tick);
  });
  await act();
  const { times, long } = await page.evaluate(() => { (globalThis as any).measuring = false; return (globalThis as any).result() as { times: number[]; long: number[] }; });
  const gaps = times.slice(1).map((t, i) => t - times[i]!).sort((a, b) => a - b), at = (q: number): number => gaps[Math.floor(q * (gaps.length - 1))]!;
  console.log(`${name.padEnd(34)} ${(1000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length)).toFixed(0).padStart(3)} hình/giây | 95%: ${at(0.95).toFixed(0)} ms | chậm nhất: ${at(1).toFixed(0)} ms | tác vụ trên 50 ms: ${long.length}`);
}

{
  const page = await pageOf(stage, 'hamy.8a', 'light', {}, before('thcs.c2.b2', 2));
  await page.goto(`${stage.origin}/hoc/thcs.c2.b2`);
  const cdp = await page.context().newCDPSession(page), box = (await page.getByRole('slider').boundingBox())!;
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOWDOWN });
  console.log(`CPU chậm ${SLOWDOWN} lần:`);
  await frames(page, 'Kéo vật nặng', async () => {
    await page.mouse.move(box.x + 90, box.y + 22);
    await page.mouse.down();
    for (let i = 0; i < 120; i++) { await page.mouse.move(box.x + 90 + (box.width - 130) * (0.5 - 0.5 * Math.cos(i / 10)), box.y + 22); await page.waitForTimeout(8); }
    await page.mouse.up();
  });
  await frames(page, 'Vẽ giấy nháp', async () => {
    await page.getByRole('button', { name: 'Mở giấy nháp' }).click();
    await page.mouse.move(300, 200);
    await page.mouse.down();
    for (let i = 0; i < 120; i++) { await page.mouse.move(500 + 200 * Math.cos(i / 8), 350 + 120 * Math.sin(i / 5)); await page.waitForTimeout(8); }
    await page.mouse.up();
  });
  await page.goto(`${stage.origin}/lo-trinh`);
  await frames(page, 'Cuộn Lộ trình', async () => { await page.mouse.move(900, 400); for (let i = 0; i < 80; i++) { await page.mouse.wheel(0, i < 40 ? 60 : -60); await page.waitForTimeout(12); } });
  await page.goto(stage.origin);
  await frames(page, 'Mở, đóng chương ở Trang chủ', async () => { for (const name of [/^Khớp và góc/, /^Giữ khớp/, /^Phần thưởng/, /^Mô-men và/]) { await page.getByRole('button', { name }).click(); await page.waitForTimeout(250); } });
  await page.context().close();
}
{
  // 4G chậm theo Lighthouse: 1,6 Mbit/giây, trễ 150 ms. Máy chủ xem thử của Vite có nén gzip.
  const page = await pageOf(stage, 'hamy.8a'), cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 93_750 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const start = Date.now();
  await page.goto(stage.origin);
  await page.getByRole('heading', { name: 'Chào Hà My' }).waitFor();
  console.log(`4G chậm, CPU chậm 4 lần: thấy Trang chủ sau ${((Date.now() - start) / 1000).toFixed(1)} giây`);
  await page.waitForLoadState('networkidle');
  const click = Date.now();
  await page.getByRole('link', { name: 'Học tiếp' }).first().click();
  await page.getByRole('slider').waitFor();
  console.log(`Bấm Học tiếp: vào bài sau ${Date.now() - click} ms`);
}
await stage.close();
process.exit(0);
