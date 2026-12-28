/** Một robot mô phỏng dùng chung cho cả phiên, vì nạp nó phải tải hơn 7 MB. Rời khu 3D một lúc thì mới giải phóng. */
import type { PoseFrame, Warning } from 'mybirobot-sdk';
import { ProgramRunner, SimulationClient } from 'mybirobot-sdk/client';
import type { DownloadReport } from './countDownloads.ts';

/** Dung lượng sau giải nén của mọi tệp Worker tải. Kiểm thử so số này với tệp thật. */
export const DOWNLOAD_BYTES = 26_253_000;
const KEEP_MS = 5 * 60_000;

export interface RobotEvents {
  onProgress(share: number): void;
  onPose(frame: PoseFrame): void;
  onWarning(warning: Warning): void;
  onLog(text: string): void;
}
export interface RobotLink { client: SimulationClient; programs: ProgramRunner; ready: Promise<unknown>; release(): void }

let shared: { client: SimulationClient; programs: ProgramRunner; ready: Promise<unknown> } | null = null;
let listener: RobotEvents | null = null;
let closing: ReturnType<typeof setTimeout> | undefined;

function close(): void {
  const old = shared;
  shared = null;
  void old?.client.dispose();
}

function create(): NonNullable<typeof shared> {
  const worker = new Worker(new URL('./simulation.worker.ts', import.meta.url), { type: 'module' });
  worker.addEventListener('message', ({ data }: MessageEvent<DownloadReport | { kind: 'other' }>) => { if (data.kind === 'downloaded') listener?.onProgress(Math.min(1, data.bytes / DOWNLOAD_BYTES)); });
  const onWarning = (warning: Warning): void => listener?.onWarning(warning);
  const client = new SimulationClient(worker, { onPose: (frame) => listener?.onPose(frame), onWarning });
  const programs = new ProgramRunner(client, () => new Worker(new URL('./student-robot.worker.ts', import.meta.url), { type: 'module' }), { onLog: (text) => listener?.onLog(text), onWarning });
  const ready = client.init();
  // Tải hỏng thì bỏ hẳn, để lần sau bấm Thử lại là tải lại từ đầu.
  ready.catch(() => { if (shared?.client === client) close(); });
  return { client, programs, ready };
}

const closeLater = (): void => { clearTimeout(closing); closing = setTimeout(close, KEEP_MS); };

/** Nạp sẵn robot khi học sinh còn ở bài ngay trước, để vào phòng 3D không phải chờ. Trả về hàm gọi khi rời bài đó. */
export function warmUp(): () => void {
  clearTimeout(closing);
  shared ??= create();
  return () => { if (!listener) closeLater(); };
}

export function openRobot(events: RobotEvents): RobotLink {
  clearTimeout(closing);
  shared ??= create();
  listener = events;
  const { client, programs, ready } = shared;
  return {
    client, programs, ready,
    release() {
      programs.stop();
      if (listener !== events) return;
      listener = null;
      closeLater();
    },
  };
}
