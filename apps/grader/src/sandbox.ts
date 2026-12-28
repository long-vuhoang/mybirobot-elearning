/** Container chạy code học sinh. Mỗi lần chạy một container mới: không mạng, không ghi được gì, không thấy tệp nào của máy chấm ngoài host.mjs. */
import { type ChildProcess, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { receive, send } from './channel.ts';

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

/** Lý do dừng do máy chấm quyết định, không phải do chương trình nói. */
export type Stopped = 'timeout' | 'exited' | 'broken';
export interface Sandbox {
  /** Gửi việc rồi nghe tới khi handle trả kết quả. Xong là container bị xóa, mỗi container chỉ dùng một lần. */
  talk<T>(first: object, handle: (message: Record<string, unknown>, reply: (message: object) => void) => T | undefined, limitMs: number): Promise<{ value: T } | { stopped: Stopped }>;
  close(): void;
}

/** Mở container và chờ chương trình bên trong sẵn sàng. Không mở được là lỗi của máy chấm nên ném lỗi, không đổ cho học sinh. */
export async function openSandbox(): Promise<Sandbox> {
  const name = `mybirobot-cham-${crypto.randomUUID()}`;
  const child = docker(['run', '--rm', '--interactive', '--name', name, ...LIMITS, '--volume', `${HOST}:/host.mjs:ro`, image(), 'timeout', '--signal', 'KILL', String(LIFE_SECONDS), 'node', '--max-old-space-size=128', '/host.mjs'], 'pipe');
  const { stdin, stdout, stderr } = child as ChildProcess & { stdin: NodeJS.WritableStream & import('node:stream').Writable; stdout: import('node:stream').Readable; stderr: import('node:stream').Readable };
  let closed = false, complaint = '';
  const close = (): void => {
    if (closed) return;
    closed = true;
    stdout.destroy();
    stdin.destroy();
    // Tắt lệnh docker thì container vẫn chạy, nên phải xóa chính container.
    docker(['rm', '--force', name], 'ignore').on('error', () => undefined);
  };
  // Phải đọc hết, nếu không chương trình ghi nhiều ra đây sẽ bị treo.
  stderr.on('data', (chunk: Buffer) => { if (complaint.length < 500) complaint += chunk.toString('utf8').slice(0, 500); });
  // Ghi vào container vừa tắt thì kênh báo lỗi. Sự kiện exit ở dưới đã lo việc đó.
  stdin.on('error', () => undefined);

  let onMessage: (message: unknown) => void = () => undefined, onStop: (why: Stopped) => void = () => undefined;
  receive(stdout, (message) => onMessage(message), () => onStop('broken'), MAX_LINE);
  try {
    await new Promise<void>((resolve, reject) => {
      const fail = (why: string): void => reject(new Error(`Không mở được container chấm bài: ${why}. ${complaint.trim()}`)), timer = setTimeout(() => fail('chờ quá lâu'), START_MS);
      child.once('error', (error) => { clearTimeout(timer); reject(error); });
      child.once('close', (code) => { clearTimeout(timer); fail(`thoát với mã ${code}`); onStop('exited'); });
      onMessage = () => { clearTimeout(timer); resolve(); };
    });
  } catch (error) { close(); throw error; }

  return {
    close,
    talk(first, handle, limitMs) {
      return new Promise((resolve, reject) => {
        const end = (result: Parameters<typeof resolve>[0]): void => { clearTimeout(timer); close(); resolve(result); }, timer = setTimeout(() => end({ stopped: 'timeout' }), limitMs);
        const reply = (message: object): void => { if (closed) return; send(stdin, message); if (stdin.writableLength > MAX_UNREAD) end({ stopped: 'broken' }); };
        onStop = (why) => end({ stopped: why });
        onMessage = (raw) => {
          if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) { end({ stopped: 'broken' }); return; }
          try { const value = handle(raw as Record<string, unknown>, reply); if (value !== undefined) end({ value }); } catch (error) { clearTimeout(timer); close(); reject(error as Error); }
        };
        if (child.exitCode !== null) end({ stopped: 'exited' }); else reply(first);
      });
    },
  };
}
