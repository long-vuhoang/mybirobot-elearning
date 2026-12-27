import type { MainModule } from '@mujoco/mujoco';
import {
  RobotError, validateCommand,
  type CommandResult, type Point, type RecordingSample, type RobotKind, type RobotState, type RunReport, type Scene, type Shape, type Warning,
} from 'mybirobot-sdk';
import { ArmsRobot } from './arms/armsRobot.ts';
import { BipedRobot } from './biped/bipedRobot.ts';
import { loadOnnxPolicy, type OrtModule, type PolicyFiles } from './biped/onnxPolicy.ts';
import type { WalkPolicy } from './biped/walk.ts';
import { GeometryReader } from './geometry.ts';
import { TICK_SECONDS, type Motion, type SimRobot } from './simRobot.ts';

export interface SimAssets {
  bipedXml: string;
  armsXml: string;
  policy: PolicyFiles;
}

export interface SessionHooks {
  /** Chờ trước mỗi nhịp để chạy đúng tốc độ hiển thị. Bỏ trống thì chạy nhanh nhất có thể. */
  pace?: (simulationTime: number) => Promise<void>;
  onTick?: (time: number) => void;
  onWarning?: (warning: Warning) => void;
}

const MAX_RUN_SECONDS = 180;
const MAX_CALLS_WITHOUT_TIME = 2000;
const MAX_JOINT_SPEED = 200;

const isMotion = (value: Motion | object): value is Motion => Symbol.iterator in value && 'next' in value;

/** Engine đã nạp, dùng chung cho mọi phiên. Không giữ trạng thái của lần chạy nào. */
export class SimEngine {
  #mujoco: MainModule;
  #assets: SimAssets;
  #policy: WalkPolicy;

  private constructor(mujoco: MainModule, assets: SimAssets, policy: WalkPolicy) {
    this.#mujoco = mujoco;
    this.#assets = assets;
    this.#policy = policy;
  }

  static async create(engines: { mujoco: MainModule; ort: OrtModule }, assets: SimAssets): Promise<SimEngine> {
    return new SimEngine(engines.mujoco, assets, await loadOnnxPolicy(engines.ort, assets.policy));
  }

  createSession(scene: Scene, hooks: SessionHooks = {}): SimSession {
    if (scene.robot === 'arms' && scene.faults) throw new RobotError('INVALID_VALUE', 'Lỗi cố ý (faults) hiện chỉ có cho robot chân.');
    if (scene.robot === 'biped' && scene.objects?.length) throw new RobotError('INVALID_VALUE', 'Vật trên bàn (objects) chỉ có cho robot tay.');
    const robot = scene.robot === 'arms'
      ? new ArmsRobot(this.#mujoco, this.#assets.armsXml, scene)
      : new BipedRobot(this.#mujoco, this.#assets.bipedXml, this.#policy, scene);
    return new SimSession(robot, scene.robot, hooks);
  }
}

/**
 * Một robot trong một cảnh. Thời gian chỉ trôi khi có lệnh đang chạy,
 * nên cùng cảnh, seed và chuỗi lệnh luôn cho cùng kết quả dù máy nhanh hay chậm.
 */
export class SimSession {
  readonly #robot: SimRobot;
  readonly #kind: RobotKind;
  readonly #hooks: SessionHooks;
  readonly #geometry: GeometryReader;
  #recording: RecordingSample[] = [];
  #busy = false;
  #disposed = false;
  #failure: RobotError | null = null;
  #callsWithoutTime = 0;
  #runId = 0;

  constructor(robot: SimRobot, kind: RobotKind, hooks: SessionHooks) {
    this.#robot = robot;
    this.#kind = kind;
    this.#hooks = hooks;
    this.#geometry = new GeometryReader(robot.model);
    robot.reset(0);
  }

  get shapes(): Shape[] { return this.#geometry.shapes; }
  /** Dung lượng bộ nhớ WASM của MuJoCo, để phát hiện rò rỉ. */
  get memoryBytes(): number { return (this.#robot.data.qpos as Float64Array).buffer.byteLength; }
  get time(): number { return this.#robot.data.time; }
  get recording(): readonly RecordingSample[] { return this.#recording; }
  readPoses(): Float32Array { return this.#geometry.readPoses(this.#robot.data); }
  state(): RobotState { return this.#robot.state(); }
  objects(): Record<string, Point> { return this.#robot instanceof ArmsRobot ? this.#robot.objectCenters() : {}; }

  report(): RunReport {
    return { ok: this.#failure === null, error: this.#failure?.toData() ?? null, state: this.state(), objects: this.objects() };
  }

  /** Về trạng thái đầu. Lệnh đang chạy (nếu có) bị hủy với lỗi STOPPED. */
  async reset(seed = 0): Promise<void> {
    if (!Number.isInteger(seed) || seed < 0) throw new RobotError('INVALID_VALUE', 'seed phải là số nguyên không âm.');
    await this.cancel();
    this.#robot.reset(seed);
    this.#recording = [];
    this.#failure = null;
    this.#callsWithoutTime = 0;
  }

  /** Hủy lệnh đang chạy và chờ nó dừng hẳn. */
  async cancel(): Promise<void> {
    this.#runId++;
    while (this.#busy) await new Promise((resolve) => setTimeout(resolve, 0));
  }

  async execute(name: string, args: Record<string, unknown> = {}): Promise<object> {
    if (this.#disposed) throw new RobotError('NOT_READY', 'Phiên mô phỏng đã đóng.');
    if (this.#failure) throw this.#failure;
    if (this.#busy) throw new RobotError('BUSY', `Robot đang làm lệnh khác nên chưa nhận "${name}". Bạn có quên "await" trước lệnh trước đó không?`);
    const { command, warnings } = validateCommand(this.#kind, name, args);
    for (const warning of warnings) this.#hooks.onWarning?.(warning);
    const outcome = this.#robot.execute(command);
    if (!isMotion(outcome)) return this.#answerInstantly(outcome);
    this.#callsWithoutTime = 0;
    return this.#run(outcome);
  }

  async dispose(): Promise<void> {
    if (this.#disposed) return;
    this.#disposed = true;
    await this.cancel();
    this.#robot.dispose();
  }

  #answerInstantly(value: object): object {
    if (++this.#callsWithoutTime > MAX_CALLS_WITHOUT_TIME) {
      throw this.#fail(new RobotError('NO_PROGRESS', 'Chương trình lặp mãi mà robot không có thời gian để di chuyển. Hãy thêm lệnh chờ, ví dụ wait(0.1), vào trong vòng lặp.'));
    }
    return Object.keys(value).length > 0 ? value : { time: this.time };
  }

  async #run(motion: Motion): Promise<CommandResult> {
    const runId = this.#runId;
    this.#busy = true;
    try {
      for (;;) {
        const step = motion.next();
        if (step.done) return { time: this.time, ...step.value };
        await this.#hooks.pace?.(this.time);
        if (runId !== this.#runId) throw new RobotError('STOPPED', 'Chương trình đã dừng.');
        await this.#robot.tick();
        this.#checkHealth();
        this.#record();
        this.#hooks.onTick?.(this.time);
      }
    } finally {
      this.#busy = false;
    }
  }

  #checkHealth(): void {
    const velocities = this.#robot.data.qvel as Float64Array;
    if (!velocities.every((v) => Math.abs(v) < MAX_JOINT_SPEED)) throw this.#fail(new RobotError('PHYSICS_ERROR', 'Mô phỏng mất ổn định nên đã dừng. Hãy bấm Làm lại.'));
    if (this.#robot.state().fell) throw this.#fail(new RobotError('FELL', `Robot bị ngã ở giây ${this.time.toFixed(1).replace('.', ',')}.`));
    if (this.time > MAX_RUN_SECONDS) throw this.#fail(new RobotError('TIMEOUT', `Chương trình đã chạy quá ${MAX_RUN_SECONDS} giây mô phỏng nên được dừng lại.`));
  }

  #fail(error: RobotError): RobotError {
    this.#failure = error;
    return error;
  }

  #record(): void {
    const { time, position, heading, tilt, velocity } = this.#robot.state();
    const commanded = this.#robot.commandedVelocity();
    this.#recording.push({ time, x: position.x, y: position.y, heading, tilt, ...velocity, commandVx: commanded.vx, commandWz: commanded.wz });
  }
}

export { TICK_SECONDS };
