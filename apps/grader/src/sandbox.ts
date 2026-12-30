/** Container chạy code học sinh. Mỗi lần chạy một container mới: không mạng, không thấy tệp nào của máy chấm ngoài host.mjs.
 *  Có hai cách mở: Docker ngay trên máy này, hoặc nhờ Cloudflare mở hộ khi có SANDBOX_HUB, xem hub.ts. */
import { type ChildProcess, spawn } from 'node:child_process';
import { connect } from 'node:net';
import type { Readable, Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { receive, send } from './channel.ts';
import { EXITED } from './hub.ts';

const HOST = fileURLToPath(new URL('../dist/host.mjs', import.meta.url));
/** Container tự tắt sau chừng này giây, phòng khi máy chấm chết trước khi kịp dọn. */
const LIFE_SECONDS = 180;
/** Tin dài nhất là danh sách điểm thưởng của một lần huấn luyện 300 ván, khoảng 1,2 triệu ký tự. Chặn để container không làm đầy bộ nhớ của máy chấm. */
const MAX_LINE = 4_000_000;
/** Số ký tự trả lời mà chương trình chưa đọc. Code bình thường luôn đọc kịp, chỉ code gửi lệnh dồn dập mới để tồn. */
const MAX_UNREAD = 10_000_000;
const START_MS = 30_000;

const image = (): string => process.env.SANDBOX_IMAGE ?? 'node:22.18.0-bookworm';
const docker = (args: string[], input: 'pipe' | 'ignore'): ChildProcess => {
  const { PATH, HOME, DOCKER_HOST } = process.env;
  return spawn(process.env.SANDBOX_DOCKER ?? 'docker', args, { stdio: [input, input, input], env: { PATH, HOME, DOCKER_HOST } });
};
const LIMITS = [
  '--network', 'none', '--read-only', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges', '--user', '65534:65534', '--ipc', 'none',
  '--memory', '256m', '--memory-swap', '256m', '--cpus', '1', '--pids-limit', '64', '--log-driver', 'none', '--pull', 'never',
];

/** Lý do dừng do máy chấm quyết định, không phải do chương trình nói. lost: mất container mà không biết vì sao. */
export type Stopped = 'timeout' | 'exited' | 'broken' | 'lost';
export interface Sandbox {
  /** Gửi việc rồi nghe tới khi handle trả kết quả. Xong là container bị xóa, mỗi container chỉ dùng một lần. */
  talk<T>(first: object, handle: (message: Record<string, unknown>, reply: (message: object) => void) => T | undefined, limitMs: number): Promise<{ value: T } | { stopped: Stopped }>;
  close(): void;
}
/** Một container vừa bật: kênh vào, kênh ra, và cách bỏ nó đi. */
interface Link { input: Writable; output: Readable; onEnd(listener: (how: 'exited' | 'lost', detail: string | Error) => void): void; discard(): void }

function dockerLink(): Link {
  const name = `mybirobot-cham-${crypto.randomUUID()}`;
  const child = docker(['run', '--rm', '--interactive', '--name', name, ...LIMITS, '--volume', `${HOST}:/host.mjs:ro`, image(), 'timeout', '--signal', 'KILL', String(LIFE_SECONDS), 'node', '--max-old-space-size=128', '/host.mjs'], 'pipe');
  const { stdin, stdout, stderr } = child as ChildProcess & { stdin: Writable; stdout: Readable; stderr: Readable };
  let complaint = '';
  // Phải đọc hết, nếu không chương trình ghi nhiều ra đây sẽ bị treo.
  stderr.on('data', (chunk: Buffer) => { if (complaint.length < 500) complaint += chunk.toString('utf8').slice(0, 500); });
  return {
    input: stdin, output: stdout,
    onEnd(listener) { child.once('error', (error) => listener('exited', error)); child.once('close', (code) => listener('exited', `thoát với mã ${code}. ${complaint.trim()}`)); },
    // Tắt lệnh docker thì container vẫn chạy, nên phải xóa chính container.
    discard() { docker(['rm', '--force', name], 'ignore').on('error', () => undefined); },
  };
}
/** Đóng ống là người trông coi hủy container. */
function hubLink(path: string): Link {
  const socket = connect(path);
  let detail = 'mất kết nối tới container';
  socket.on('error', (error) => { detail = error.message; });
  return { input: socket, output: socket, onEnd: (listener) => { socket.once('close', () => listener('lost', detail)); }, discard: () => undefined };
}

/** Mở container và chờ chương trình bên trong sẵn sàng. Không mở được là lỗi của máy chấm nên ném lỗi, không đổ cho học sinh. */
export async function openSandbox(): Promise<Sandbox> {
  const link = process.env.SANDBOX_HUB ? hubLink(process.env.SANDBOX_HUB) : dockerLink(), { input, output } = link;
  let closed = false, ended: Stopped | null = null;
  const close = (): void => {
    if (closed) return;
    closed = true;
    output.destroy();
    input.destroy();
    link.discard();
  };
  // Ghi vào container vừa tắt thì kênh báo lỗi. Sự kiện onEnd ở dưới đã lo việc đó.
  input.on('error', () => undefined);

  let onMessage: (message: unknown) => void = () => undefined, onStop: (why: Stopped) => void = () => undefined;
  const stop = (why: Stopped): void => { ended ??= why; onStop(why); };
  receive(output, (message) => { if (process.env.SANDBOX_HUB && (message as { kind?: unknown } | null)?.kind === EXITED) stop('exited'); else onMessage(message); }, () => onStop('broken'), MAX_LINE);
  try {
    await new Promise<void>((resolve, reject) => {
      const fail = (why: string | Error): void => { clearTimeout(timer); reject(why instanceof Error ? why : new Error(`Không mở được container chấm bài: ${why}`)); }, timer = setTimeout(() => fail('chờ quá lâu'), START_MS);
      link.onEnd((how, detail) => { fail(detail); stop(how); });
      onStop = (why) => fail(why);
      onMessage = () => { clearTimeout(timer); resolve(); };
    });
  } catch (error) { close(); throw error; }

  return {
    close,
    talk(first, handle, limitMs) {
      return new Promise((resolve, reject) => {
        const end = (result: Parameters<typeof resolve>[0]): void => { clearTimeout(timer); close(); resolve(result); }, timer = setTimeout(() => end({ stopped: 'timeout' }), limitMs);
        const reply = (message: object): void => { if (closed) return; send(input, message); if (input.writableLength > MAX_UNREAD) end({ stopped: 'broken' }); };
        onStop = (why) => end({ stopped: why });
        onMessage = (raw) => {
          if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) { end({ stopped: 'broken' }); return; }
          try { const value = handle(raw as Record<string, unknown>, reply); if (value !== undefined) end({ value }); } catch (error) { clearTimeout(timer); close(); reject(error as Error); }
        };
        if (ended) end({ stopped: ended }); else reply(first);
      });
    },
  };
}

/** Mất container giữa chừng: có thể tại mạng, cũng có thể tại chính code làm sập cả máy ảo. */
export class SandboxLost extends Error { constructor() { super('Mất container giữa chừng.'); } }
const LOST_TIMES = 3;
/** Mất container thì chạy lại trong container mới. Ba lần liền đều mất thì là tại code: attempt nhận last = true và phải kết luận, nếu không ai cố làm sập máy sẽ được giữ sao tạm. */
export async function steady<T>(attempt: (last: boolean, first: boolean) => Promise<T>): Promise<T> {
  for (let time = 1; ; time++) {
    try { return await attempt(time === LOST_TIMES, time === 1); } catch (error) { if (!(error instanceof SandboxLost) || time === LOST_TIMES) throw error; }
  }
}
