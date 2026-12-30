/** Máy chấm: npm run grader. Cần DATABASE_URL và Docker.
 *  Chạy mô phỏng tốn CPU nên mỗi bài một tiến trình. GRADERS là số tiến trình, mặc định nửa số nhân nhưng không quá 4.
 *  Có HUB_PORT là đang chạy trong container của Cloudflare: không có Docker, nhờ bên ngoài mở container hộ qua hub.ts, và hết việc thì báo để được tắt.
 *  Người chạy lệnh này phải mở được container, tức là có quyền rất lớn trên máy: dành riêng một máy cho nó, không đặt chung với cơ sở dữ liệu. */
import cluster from 'node:cluster';
import { availableParallelism } from 'node:os';
import postgres from 'postgres';
import { gradeSubmission } from './grade.ts';
import { openHub } from './hub.ts';
import { adopt, giveBack, hasWork, type Job, work } from './queue.ts';

const print = (line: object): void => { process.stdout.write(`${JSON.stringify(line)}\n`); };
const url = process.env.DATABASE_URL;
if (!url) { print({ error: 'Thiếu DATABASE_URL.' }); process.exit(1); }
/** Hết bài chừng này lâu thì xin tắt. Tắt sớm quá thì em nộp ngay sau đó phải chờ bật lại. */
const QUIET_MS = 60_000, LOOK_EVERY_MS = 5000;
const stopping = new AbortController();
for (const signal of ['SIGTERM', 'SIGINT'] as const) process.once(signal, () => stopping.abort());

if (cluster.isPrimary) {
  const sql = postgres(url, { max: 1, idle_timeout: 10, onnotice: () => undefined }), held = new Map<number, Pick<Job, 'id' | 'tries'>>();
  cluster.on('message', (child, { job }: { job: Pick<Job, 'id' | 'tries'> | null }) => { if (job) held.set(child.id, job); else held.delete(child.id); });
  const count = Math.max(1, Number(process.env.GRADERS) || Math.min(4, Math.floor(availableParallelism() / 2)));
  const hub = process.env.HUB_PORT ? await openHub(Number(process.env.HUB_PORT)) : null, fork = () => cluster.fork(hub ? { SANDBOX_HUB: hub.path } : {});
  // Trên Cloudflare chỉ có một máy chấm. Không nhận lại thì em phải chờ 5 phút mới tới lượt.
  if (hub) await adopt(sql).catch(() => undefined);
  for (let i = 0; i < count; i++) fork();
  print({ graders: count });
  if (hub) {
    let busyAt = Date.now();
    const looking = setInterval(() => {
      // Không hỏi được thì coi như còn việc: tắt nhầm thì bài nằm chờ mà không ai chấm.
      void (held.size ? Promise.resolve(true) : hasWork(sql).catch(() => true)).then((busy) => { if (busy) busyAt = Date.now(); else if (Date.now() - Math.max(busyAt, hub.woken().at) > QUIET_MS) hub.idle(); });
    }, LOOK_EVERY_MS);
    stopping.signal.addEventListener('abort', () => { clearInterval(looking); });
    cluster.on('exit', () => { if (stopping.signal.aborted && !Object.keys(cluster.workers ?? {}).length) hub.close(); });
  }
  stopping.signal.addEventListener('abort', () => { for (const child of Object.values(cluster.workers ?? {})) child?.kill('SIGTERM'); });
  cluster.on('exit', (child, code, signal) => {
    const job = held.get(child.id);
    held.delete(child.id);
    // Trả bài nó đang cầm về hàng ngay. Không trả được thì bài cũng tự về khi hết hạn khóa.
    if (job) giveBack(sql, job).catch(() => undefined);
    if (stopping.signal.aborted) { if (!Object.keys(cluster.workers ?? {}).length) void sql.end({ timeout: 5 }); return; }
    print({ error: `một tiến trình chấm vừa chết (${signal ?? code}), mở lại` });
    setTimeout(fork, 1000);
  });
} else {
  const sql = postgres(url, { max: 2, onnotice: () => undefined });
  await work(sql, { grade: gradeSubmission, log: print, signal: stopping.signal, onHold: (job) => process.send?.({ job }) });
  await sql.end({ timeout: 5 });
  process.exit(0);
}
