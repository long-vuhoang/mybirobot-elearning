/** Tiến trình TIN CẬY: giữ mô phỏng, nhận lệnh từ tiến trình con, tự đo kết quả.
 *  Khi triển khai, đặt cả hai trong container không có mạng, hệ thống tệp chỉ đọc, giới hạn CPU và bộ nhớ. */
import { spawn } from 'node:child_process';
import type { Duplex } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { RobotError, type RobotErrorCode, type RunReport, type Scene } from 'mybirobot-sdk';
import { checkRun, type Check, type CheckResult } from 'lessons';
import { loadNodeEngine } from 'sim-core/node';
import { CHANNEL_FD, receive, send } from './channel.ts';

const WALL_LIMIT_MS = 20_000;
/** Tin thật của tiến trình con chỉ vài trăm ký tự. Chặn để nó không làm đầy bộ nhớ của máy chấm. */
const MAX_LINE = 1_000_000;
/** Số byte trả lời mà tiến trình con chưa đọc. Code bình thường luôn đọc kịp, chỉ code gửi lệnh dồn dập mới để tồn. */
const MAX_UNREAD = 10_000_000;
const HOST = fileURLToPath(new URL('./program-host.ts', import.meta.url));
/** Nạp một lần rồi dùng cho mọi bài nộp. */
export const engine = await loadNodeEngine();
type Session = ReturnType<typeof engine.createSession>;

export interface Job { scene: Scene; checks: Check[]; code: string; seed: number }
export interface Graded extends CheckResult { report: RunReport }

type Message = { kind: 'command'; id: number; name: string; args: Record<string, unknown> } | { kind: 'finished' } | { kind: 'crashed'; error: RobotError };
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** Code học sinh ghi được thẳng vào kênh, nên tin nào cũng có thể là giả. Trả null khi sai khuôn. */
function readMessage(raw: unknown): Message | null {
  if (!isRecord(raw)) return null;
  const { kind, id, name, args, error } = raw;
  if (kind === 'finished') return { kind };
  if (kind === 'command' && typeof id === 'number' && typeof name === 'string' && isRecord(args)) return { kind, id, name, args };
  if (kind === 'crashed' && isRecord(error) && typeof error.code === 'string' && typeof error.message === 'string') {
    return { kind, error: new RobotError(error.code as RobotErrorCode, error.message, typeof error.line === 'number' ? error.line : undefined) };
  }
  return null;
}

/** Chạy code trong tiến trình con. Trả lỗi của học sinh, hoặc null khi chạy hết. Chỉ ném khi chính máy chấm hỏng. */
async function runIsolated(code: string, session: Session, wallLimitMs: number): Promise<RobotError | null> {
  const child = spawn(process.execPath, ['--max-old-space-size=128', HOST], { env: {}, stdio: ['ignore', 'ignore', 'ignore', 'pipe'] });
  let timer: NodeJS.Timeout | undefined;
  try {
    return await new Promise<RobotError | null>((resolve, reject) => {
      child.on('error', reject);
      const channel = child.stdio[CHANNEL_FD] as Duplex;
      const end = (error: RobotError | null): void => { channel.destroy(); resolve(error); };
      timer = setTimeout(() => end(new RobotError('STUDENT_TIMEOUT', 'Chương trình chạy quá lâu trên máy chủ.')), wallLimitMs);
      child.once('exit', () => end(new RobotError('STUDENT_CODE', 'Chương trình dừng đột ngột.')));
      // Ghi vào tiến trình con vừa tắt thì kênh báo lỗi. Sự kiện exit ở trên đã lo việc đó.
      channel.on('error', () => undefined);
      const broken = (): void => end(new RobotError('STUDENT_CODE', 'Chương trình gửi dữ liệu lạ cho máy chấm.'));
      const answer = (reply: object): void => { send(channel, reply); if (channel.writableLength > MAX_UNREAD) broken(); };
      receive(channel, (raw) => {
        const message = readMessage(raw);
        if (!message) broken();
        else if (message.kind === 'finished') end(null);
        else if (message.kind === 'crashed') end(message.error);
        else session.execute(message.name, message.args).then(
          (value) => answer({ kind: 'reply', id: message.id, value }),
          (cause) => answer({ kind: 'failure', id: message.id, error: RobotError.from(cause).toData() }),
        );
      }, broken, MAX_LINE);
      send(channel, { kind: 'run', code });
    });
  } finally {
    clearTimeout(timer);
    child.kill('SIGKILL');
  }
}

export async function regrade({ scene, checks, code, seed }: Job, wallLimitMs = WALL_LIMIT_MS): Promise<Graded> {
  const session = engine.createSession(scene);
  try {
    await session.reset(seed);
    const error = await runIsolated(code, session, wallLimitMs);
    await session.cancel();
    const measured = session.report();
    const report: RunReport = { ...measured, ok: error === null && measured.ok, error: error?.toData() ?? measured.error };
    return { ...checkRun(checks, { scene, report, recording: session.recording, code }), report };
  } finally {
    await session.dispose();
  }
}
