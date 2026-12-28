/** Máy chấm: npm run grader. Cần DATABASE_URL và Docker.
 *  Chạy mô phỏng tốn CPU nên mỗi bài một tiến trình. GRADERS là số tiến trình, mặc định nửa số nhân nhưng không quá 4.
 *  Người chạy lệnh này phải mở được container, tức là có quyền rất lớn trên máy: dành riêng một máy cho nó, không đặt chung với cơ sở dữ liệu. */
import cluster from 'node:cluster';
import { availableParallelism } from 'node:os';
import postgres from 'postgres';
import { gradeSubmission } from './grade.ts';
import { giveBack, type Job, work } from './queue.ts';

const print = (line: object): void => { process.stdout.write(`${JSON.stringify(line)}\n`); };
const url = process.env.DATABASE_URL;
if (!url) { print({ error: 'Thiếu DATABASE_URL.' }); process.exit(1); }
const stopping = new AbortController();
for (const signal of ['SIGTERM', 'SIGINT'] as const) process.once(signal, () => stopping.abort());

if (cluster.isPrimary) {
  const sql = postgres(url, { max: 1, idle_timeout: 10, onnotice: () => undefined }), held = new Map<number, Pick<Job, 'id' | 'tries'>>();
  cluster.on('message', (child, { job }: { job: Pick<Job, 'id' | 'tries'> | null }) => { if (job) held.set(child.id, job); else held.delete(child.id); });
  const count = Math.max(1, Number(process.env.GRADERS) || Math.min(4, Math.floor(availableParallelism() / 2)));
  for (let i = 0; i < count; i++) cluster.fork();
  print({ graders: count });
  stopping.signal.addEventListener('abort', () => { for (const child of Object.values(cluster.workers ?? {})) child?.kill('SIGTERM'); });
  cluster.on('exit', (child, code, signal) => {
    const job = held.get(child.id);
    held.delete(child.id);
    // Trả bài nó đang cầm về hàng ngay. Không trả được thì bài cũng tự về khi hết hạn khóa.
    if (job) giveBack(sql, job).catch(() => undefined);
    if (stopping.signal.aborted) { if (!Object.keys(cluster.workers ?? {}).length) void sql.end({ timeout: 5 }); return; }
    print({ error: `một tiến trình chấm vừa chết (${signal ?? code}), mở lại` });
    setTimeout(() => cluster.fork(), 1000);
  });
} else {
  const sql = postgres(url, { max: 2, onnotice: () => undefined });
  await work(sql, { grade: gradeSubmission, log: print, signal: stopping.signal, onHold: (job) => process.send?.({ job }) });
  await sql.end({ timeout: 5 });
  process.exit(0);
}
