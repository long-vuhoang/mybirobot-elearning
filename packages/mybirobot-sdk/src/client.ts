import { RobotError } from './errors.ts';
import type { SimMessage, SimRequest, SimRequestMessage, SimResponses, StudentInput, StudentOutput } from './protocol.ts';
import type { PoseFrame, RecordingSample, RunReport, Scene, Shape, Warning } from './types.ts';

export interface SimulationEvents {
  onPose?: (frame: PoseFrame) => void;
  onWarning?: (warning: Warning) => void;
}

type Pending = { resolve: (value: never) => void; reject: (error: RobotError) => void };

/** Điều khiển Worker mô phỏng từ trang web. Vòng đời: init → load → (reset, chạy)* → dispose. */
export class SimulationClient {
  #worker: Worker;
  #events: SimulationEvents;
  #pending = new Map<number, Pending>();
  #nextId = 1;
  #disposed = false;

  constructor(worker: Worker, events: SimulationEvents = {}) {
    this.#worker = worker;
    this.#events = events;
    worker.onmessage = ({ data }: MessageEvent<SimMessage>) => this.#receive(data);
    worker.onerror = (event) => this.#failAll(new RobotError('LOAD_FAILED', `Worker mô phỏng bị lỗi: ${event.message || 'không nạp được'}.`));
  }

  /** Nạp MuJoCo, mô hình và policy. Gọi một lần, dùng cho mọi bài. */
  init(): Promise<null> { return this.#request({ op: 'init' }); }
  /** Dựng cảnh mới, thay cảnh cũ. */
  async load(scene: Scene): Promise<Shape[]> { return (await this.#request({ op: 'load', scene })).shapes; }
  reset(seed = 0): Promise<null> { return this.#request({ op: 'reset', seed }); }
  execute(name: string, args: Record<string, unknown>): Promise<object> { return this.#request({ op: 'execute', name, args }); }
  cancel(): Promise<null> { return this.#request({ op: 'cancel' }); }
  pause(): Promise<null> { return this.#request({ op: 'pause' }); }
  resume(): Promise<null> { return this.#request({ op: 'resume' }); }
  /** 1 là tốc độ thật, 4 là nhanh gấp bốn (nếu máy theo kịp). */
  setSpeed(speed: number): Promise<null> { return this.#request({ op: 'setSpeed', speed }); }
  getReport(): Promise<RunReport> { return this.#request({ op: 'getReport' }); }
  /** Bản ghi cả lần chạy. Nặng, chỉ gọi khi chương trình đã kết thúc. */
  getRecording(): Promise<RecordingSample[]> { return this.#request({ op: 'getRecording' }); }

  async dispose(): Promise<void> {
    if (this.#disposed) return;
    await this.#request({ op: 'dispose' }).catch(() => undefined);
    this.#disposed = true;
    this.#worker.terminate();
    this.#failAll(new RobotError('NOT_READY', 'Phiên mô phỏng đã đóng.'));
  }

  #request<R extends SimRequest>(request: R): Promise<SimResponses[R['op']]> {
    if (this.#disposed) return Promise.reject(new RobotError('NOT_READY', 'Phiên mô phỏng đã đóng.'));
    const id = this.#nextId++;
    return new Promise((resolve, reject) => {
      this.#pending.set(id, { resolve, reject });
      this.#worker.postMessage({ ...request, id } satisfies SimRequestMessage);
    });
  }

  #receive(message: SimMessage): void {
    if (message.kind === 'pose') { this.#events.onPose?.(message); return; }
    if (message.kind === 'warning') { this.#events.onWarning?.(message.warning); return; }
    const pending = this.#pending.get(message.id);
    this.#pending.delete(message.id);
    if (message.kind === 'reply') pending?.resolve(message.value as never);
    else pending?.reject(RobotError.from(message.error));
  }

  #failAll(error: RobotError): void {
    for (const { reject } of this.#pending.values()) reject(error);
    this.#pending.clear();
  }
}

export interface ProgramEvents {
  onLog?: (text: string) => void;
  onWarning?: (warning: Warning) => void;
}

const HEARTBEAT_MS = 250;
const UNRESPONSIVE_MS = 2000;

/**
 * Chạy code học sinh trong Worker riêng, mỗi lần chạy một Worker mới.
 * Vòng lặp vô tận chỉ làm treo Worker đó và bị tắt sau UNRESPONSIVE_MS.
 */
export class ProgramRunner {
  #client: SimulationClient;
  #createWorker: () => Worker;
  #events: ProgramEvents;
  #stopCurrent: ((reason: RobotError) => void) | null = null;

  constructor(client: SimulationClient, createWorker: () => Worker, events: ProgramEvents = {}) {
    this.#client = client;
    this.#createWorker = createWorker;
    this.#events = events;
  }

  get running(): boolean { return this.#stopCurrent !== null; }

  /** Đưa robot về đầu rồi chạy. Không ném lỗi của học sinh: lỗi nằm trong RunReport. */
  async run(code: string, seed = 0): Promise<RunReport> {
    if (this.running) throw new RobotError('BUSY', 'Chương trình đang chạy. Hãy bấm Dừng trước.');
    let stop: (reason: RobotError) => void = () => undefined;
    const stopped = new Promise<never>((_, reject) => { stop = reject; });
    this.#stopCurrent = stop;
    let error: RobotError | null = null;
    try {
      await Promise.race([this.#client.reset(seed), stopped]);
      await this.#runInWorker(code, stopped, stop);
    } catch (cause) {
      error = RobotError.from(cause, 'STUDENT_CODE');
      await this.#client.cancel();
    } finally {
      this.#stopCurrent = null;
    }
    const report = await this.#client.getReport();
    return { ...report, ok: error === null && report.ok, error: error?.toData() ?? report.error };
  }

  stop(): void { this.#stopCurrent?.(new RobotError('STOPPED', 'Chương trình đã dừng.')); }

  async #runInWorker(code: string, stopped: Promise<never>, stop: (reason: RobotError) => void): Promise<void> {
    const worker = this.#createWorker();
    const send = (message: StudentInput): void => worker.postMessage(message);
    let lastSeen = performance.now();
    const heartbeat = setInterval(() => {
      if (performance.now() - lastSeen > UNRESPONSIVE_MS) {
        stop(new RobotError('STUDENT_TIMEOUT', 'Chương trình lặp mãi không nghỉ nên đã bị dừng. Trong vòng lặp cần có lệnh "await", ví dụ await robot.wait(0.1).'));
      } else send({ kind: 'ping' });
    }, HEARTBEAT_MS);
    const finished = new Promise<void>((resolve, reject) => {
      worker.onerror = (event) => reject(new RobotError('STUDENT_CODE', event.message || 'Không khởi động được chương trình.'));
      worker.onmessage = ({ data }: MessageEvent<StudentOutput>) => {
        lastSeen = performance.now();
        if (data.kind === 'command') {
          this.#client.execute(data.name, data.args).then(
            (value) => send({ kind: 'reply', id: data.id, value }),
            (error: RobotError) => send({ kind: 'failure', id: data.id, error: error.toData() }),
          );
        } else if (data.kind === 'log') this.#events.onLog?.(data.text);
        else if (data.kind === 'crashed') reject(RobotError.from(data.error));
        else if (data.kind === 'finished') {
          if (data.forgotAwait) this.#events.onWarning?.({ code: 'FORGOT_AWAIT', message: 'Có lệnh robot thiếu "await" ở phía trước, nên thứ tự chạy có thể sai.' });
          resolve();
        }
      };
    });
    send({ kind: 'run', code });
    try {
      await Promise.race([finished, stopped]);
    } finally {
      clearInterval(heartbeat);
      worker.terminate();
    }
  }
}
