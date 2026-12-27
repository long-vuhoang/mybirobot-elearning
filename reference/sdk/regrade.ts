/** Tiến trình TIN CẬY: giữ mô phỏng, nhận lệnh từ tiến trình con, tự đo kết quả.
 *  Khi triển khai, đặt cả hai trong container không có mạng, hệ thống tệp chỉ đọc, giới hạn CPU và bộ nhớ. */
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { RobotError, type RunReport, type Scene } from 'mybirobot-sdk';
import { checkRun, type Check, type CheckResult } from 'lessons';
import { loadNodeEngine } from 'sim-core/node';

const WALL_LIMIT_MS = 20_000;
/** Nạp một lần rồi dùng cho mọi bài nộp. */
export const engine = await loadNodeEngine();

export interface Job { scene: Scene; checks: Check[]; code: string; seed: number }
export interface Graded extends CheckResult { report: RunReport }

export async function regrade({ scene, checks, code, seed }: Job, wallLimitMs = WALL_LIMIT_MS): Promise<Graded> {
  const session = engine.createSession(scene);
  await session.reset(seed);
  const child = fork(fileURLToPath(new URL('./program-host.ts', import.meta.url)), [], {
    env: {}, stdio: 'ignore', serialization: 'advanced', execArgv: ['--max-old-space-size=128'],
  });
  let error: RobotError | null = null;
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new RobotError('STUDENT_TIMEOUT', 'Chương trình chạy quá lâu trên máy chủ.')), wallLimitMs);
      const end = (then: () => void) => () => { clearTimeout(timer); then(); };
      child.once('exit', end(() => reject(new RobotError('STUDENT_CODE', 'Chương trình dừng đột ngột.'))));
      child.on('message', (raw) => {
        const m = raw as { kind: string; id: number; name: string; args: Record<string, unknown>; error?: unknown };
        if (m.kind === 'command') {
          // Tiến trình con có thể đã bị tắt khi lệnh xong, nên kiểm tra trước khi trả lời.
          const answer = (message: object): void => { if (child.connected) child.send(message, () => undefined); };
          session.execute(String(m.name), Object(m.args)).then(
            (value) => answer({ kind: 'reply', id: m.id, value }),
            (cause) => answer({ kind: 'failure', id: m.id, error: RobotError.from(cause).toData() }),
          );
        } else if (m.kind === 'finished') end(resolve)();
        else if (m.kind === 'crashed') end(() => reject(RobotError.from(m.error, 'STUDENT_CODE')))();
      });
      child.send({ kind: 'run', code });
    });
  } catch (cause) {
    error = RobotError.from(cause, 'STUDENT_CODE');
  }
  child.removeAllListeners();
  child.kill('SIGKILL');
  await session.cancel();
  const measured = session.report();
  const report: RunReport = { ...measured, ok: error === null && measured.ok, error: error?.toData() ?? measured.error };
  const result = checkRun(checks, { scene, report, recording: session.recording, code });
  await session.dispose();
  return { ...result, report };
}
