/** Đổi bài 3D qua lại nhiều lần xem bộ nhớ và số Worker có tăng mãi không, với bài viết code, bài ghép khối, và khi đổi giữa hai loại robot. Chạy: node apps/web/tests/memory.ts [số lần]. */
import { before, openStage, pageOf, type Student } from './helpers.ts';

const ROUNDS = Number(process.argv[2] ?? 20);
const stage = await openStage('dist-duyet');
let leaking = false;

async function trial(name: string, student: Student, after: string, lessons: [RegExp, RegExp]): Promise<void> {
  const page = await pageOf(stage, student, 'dark', {}, before(after, 0));
  page.setDefaultTimeout(30_000);
  const cdp = await page.context().newCDPSession(page);
  const measure = async (): Promise<{ heap: number; nodes: number; contexts: number; workers: number }> => {
    await cdp.send('HeapProfiler.collectGarbage');
    const { usedSize } = await cdp.send('Runtime.getHeapUsage'), { nodes } = await cdp.send('Memory.getDOMCounters');
    return { heap: usedSize / 1e6, nodes, contexts: await page.locator('canvas').count(), workers: page.workers().length };
  };
  await page.goto(`${stage.origin}/lo-trinh`);
  const seen: Awaited<ReturnType<typeof measure>>[] = [];
  for (let round = 1; round <= ROUNDS; round++) {
    await page.getByRole('button', { name: round % 2 ? lessons[0] : lessons[1] }).click();
    await page.getByRole('link', { name: 'Học lại' }).click();
    await page.waitForFunction(() => { const run = document.querySelector<HTMLButtonElement>('.bot-controls .quiet'); return run && !run.disabled; });
    await page.locator('.cm-content, .blocklyFlyout').first().waitFor();
    const run = page.getByRole('button', { name: 'Chạy', exact: true });
    if (await run.isEnabled()) await run.click();
    await page.waitForTimeout(300);
    seen.push(await measure());
    await page.getByRole('link', { name: 'Thoát, về Lộ trình' }).click();
    await page.getByRole('link', { name: 'Học tiếp' }).waitFor();
    if (round === 1 || round % 5 === 0) { const { heap, nodes, contexts, workers } = seen.at(-1)!; console.log(`${name}, lần ${String(round).padStart(2)}: ${heap.toFixed(1)} MB, ${nodes} nút, ${contexts} khung vẽ, ${workers} Worker`); }
  }
  // So trung bình năm lần đầu (bỏ lần nạp) với năm lần cuối.
  const mean = (part: typeof seen): number => part.reduce((sum, { heap }) => sum + heap, 0) / part.length, grown = mean(seen.slice(-5)) - mean(seen.slice(1, 6));
  const nodes = seen.at(-1)!.nodes - seen[1]!.nodes;
  console.log(`${name}: bộ nhớ trang thay đổi ${grown.toFixed(1)} MB, số nút thay đổi ${nodes} sau ${ROUNDS} lần đổi bài.`);
  // Hai bài có số dòng code khác nhau nên số nút xê dịch một chút. Rò rỉ thì cộng dồn qua từng lần.
  if (grown > 5 || nodes > 200) leaking = true;
  await page.context().close();
}

await Promise.all([
  trial('Viết code', 'quanghuy.11b', 'thpt.c5.b1', [/^Bộ điều khiển đi tới đích/, /^Từ khối lệnh sang code/]),
  trial('Ghép khối', 'hamy.8a', 'thcs.c5.b1', [/^Tự sửa đường đi/, /^Khớp xoay bao nhiêu/]),
  trial('Robot tay và robot chân', 'minhan.5a', 'lop5.c5.b1', [/^Nhặt khối vuông/, /^Đi hình vuông/]),
]);
await stage.close();
process.exit(leaking ? 1 : 0);
