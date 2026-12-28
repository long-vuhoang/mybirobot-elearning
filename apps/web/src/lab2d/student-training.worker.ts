/** Worker huấn luyện. Code học sinh chạy ở đây, không bao giờ chạy trong trang chính.
 *  Tên tệp bắt đầu bằng student- để vite.config.ts xếp vào thư mục có CSP chặn mạng. */
import { cos, sin, wrap } from 'lab2d';
import { type Lab2dPayload, type Problem, problemOf, rewardOf } from './reward.ts';
import { type Outcome, type Progress, training } from './training.ts';

export interface Order { payload: Lab2dPayload; seeds: number[]; /** Nghỉ giữa hai khối cho học sinh kịp nhìn đường cong lớn dần. */ paceMs: number }
export type Report = { kind: 'ready' } | { kind: 'progress'; progress: Progress } | { kind: 'done'; outcome: Outcome } | { kind: 'failed'; problem: Problem };

// Hàm lượng giác của các trình duyệt lệch nhau ở chữ số cuối, đủ làm kết quả học khác đi. Máy chấm phải thay y như vậy.
Math.sin = (x) => sin(wrap(x));
Math.cos = (x) => cos(wrap(x));

const send = (report: Report): void => postMessage(report);

addEventListener('message', async ({ data }: MessageEvent<Order>) => {
  try {
    const run = training(rewardOf(data.payload), data.seeds);
    for (;;) {
      const step = run.next();
      if (step.done) { send({ kind: 'done', outcome: step.value }); return; }
      send({ kind: 'progress', progress: step.value });
      if (data.paceMs) await new Promise((resolve) => setTimeout(resolve, data.paceMs));
    }
  } catch (error) { send({ kind: 'failed', problem: problemOf(error) }); }
});
send({ kind: 'ready' });
