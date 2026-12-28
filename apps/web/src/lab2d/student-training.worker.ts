/** Worker huấn luyện một seed. Code học sinh chạy ở đây, không bao giờ chạy trong trang chính.
 *  Tên tệp bắt đầu bằng student- để vite.config.ts xếp vào thư mục có CSP chặn mạng. */
import { type CodeProblem, type Env, type Lab2dPayload, problemOf, type SeedResult, shareTrig, type Shown, training } from 'grading/lab2d';

export interface Order { env: Env; payload: Lab2dPayload; seed: number }
/** alive: vẫn đang học. Trang tắt Worker nào im lặng quá lâu. */
export type Report = { kind: 'ready' } | { kind: 'alive' } | { kind: 'round'; round: Shown } | { kind: 'done'; result: SeedResult } | { kind: 'failed'; problem: CodeProblem };

const ALIVE_MS = 250;

shareTrig();

const send = (report: Report): void => postMessage(report);

addEventListener('message', async ({ data }: MessageEvent<Order>) => {
  try {
    const run = training(data.env, data.payload, data.seed);
    for (let last = performance.now(); ;) {
      const step = run.next();
      if (step.done) { send({ kind: 'done', result: step.value }); return; }
      if (step.value) send({ kind: 'round', round: step.value });
      if (performance.now() - last < ALIVE_MS) continue;
      send({ kind: 'alive' });
      await new Promise((resolve) => setTimeout(resolve));
      last = performance.now();
    }
  } catch (error) { send({ kind: 'failed', problem: problemOf(error) }); }
});
send({ kind: 'ready' });
