import { JOINT_COUNT, MYBIPEDAL } from './config.ts';
import { makeCommand } from './pd.ts';
import type { ObservationTerm, PolicyConfig } from './policyConfig.ts';
import type { JointCommand, RobotState, VelocityCommand } from './types.ts';

/** Hai mạng nơ-ron đã train: encoder ước lượng vận tốc, actor chọn góc khớp. */
export interface WalkPolicy {
  readonly config: PolicyConfig;
  estimateVelocity(history: Float32Array): Promise<Float32Array>;
  act(input: Float32Array): Promise<Float32Array>;
}

/** Bộ lọc thông thấp bậc hai, cùng công thức với digital_lp_filter trong Mybipedal-deploy. */
export class LowPassFilter {
  #a: number;
  #b1: number;
  #b2: number;
  #in: [number, number];
  #out: [number, number];

  constructor(cutoff: number, dt: number, initial: number) {
    const w = cutoff * dt;
    const den = 2500 * w * w + 7071 * w + 10000;
    this.#a = (2500 * w * w) / den;
    this.#b1 = -(5000 * w * w - 20000) / den;
    this.#b2 = -(2500 * w * w - 7071 * w + 10000) / den;
    this.#in = [initial, initial];
    this.#out = [initial, initial];
  }

  next(value: number): number {
    const out = this.#a * (value + 2 * this.#in[0] + this.#in[1]) + this.#b1 * this.#out[0] + this.#b2 * this.#out[1];
    this.#in = [value, this.#in[0]];
    this.#out = [out, this.#out[0]];
    return out;
  }
}

/**
 * Những con số robot "cảm nhận" được trước mỗi quyết định, đúng thứ tự và hệ số lúc train.
 * Với policy hiện tại là 42 số: vận tốc góc (3), hướng trọng lực (3), góc khớp (10),
 * vận tốc khớp (10), hành động trước (10), nhịp chân (2), thông số nhịp (4).
 */
export function buildObservation(config: PolicyConfig, state: RobotState, lastAction: ArrayLike<number>, gaitPhase: number): Float32Array {
  const { gait, defaultPose, observation } = config;
  const values: Record<ObservationTerm, ArrayLike<number>> = {
    angular_velocity: state.angularVelocity,
    projected_gravity: state.projectedGravity,
    joint_position: state.jointPosition.map((q, i) => q - defaultPose[i]!),
    joint_velocity: state.jointVelocity,
    last_action: lastAction,
    gait_phase: [Math.sin(2 * Math.PI * gaitPhase), Math.cos(2 * Math.PI * gaitPhase)],
    gait_command: [gait.frequency, gait.offset, gait.duration, gait.swingHeight],
  };
  const result = new Float32Array(observation.size);
  let at = 0;
  for (const { name, scale } of observation.terms) {
    const term = values[name];
    for (let i = 0; i < term.length; i++) result[at++] = term[i]! * scale;
  }
  return result;
}

const clamp = (value: number, limit: number): number => Math.max(-limit, Math.min(limit, value));

/** Bộ điều khiển đi bộ: policy nghĩ theo nhịp policyHz, bộ lọc làm mượt lệnh 1000 lần/giây. */
export class WalkController {
  #policy: WalkPolicy;
  #config: PolicyConfig;
  #filters: LowPassFilter[];
  #history: Float32Array | null = null;
  #action = new Float32Array(JOINT_COUNT);
  #phase = 0;

  /** `config` mặc định là cấu hình của policy. Bài 6 truyền bản bị sửa sai để làm hỏng robot. */
  constructor(policy: WalkPolicy, state: RobotState, config: PolicyConfig = policy.config) {
    this.#policy = policy;
    this.#config = config;
    this.#filters = Array.from(state.jointPosition, (q) => new LowPassFilter(config.lowPassCutoff, MYBIPEDAL.controlDt, q));
  }

  /** Một lần suy nghĩ của policy. `dt` là khoảng thời gian giữa hai lần suy nghĩ. */
  async think(state: RobotState, command: VelocityCommand, dt: number): Promise<void> {
    const { action, gait, observation: { size, historyLength, clip } } = this.#config;
    this.#phase = (this.#phase + gait.frequency * dt) % 1;
    const obs = buildObservation(this.#config, state, this.#action, this.#phase);

    if (!this.#history) {
      this.#history = new Float32Array(size * historyLength);
      for (let i = 0; i < historyLength; i++) this.#history.set(obs, i * size);
    } else {
      this.#history.copyWithin(0, size);
      this.#history.set(obs, size * (historyLength - 1));
    }

    const velocity = await this.#policy.estimateVelocity(this.#history);
    const input = Float32Array.from([...velocity, ...obs.map((v) => clamp(v, clip)), command.vx, command.vy, command.wz]);
    this.#action = (await this.#policy.act(input)).map((v) => clamp(v, action.clip));
  }

  /** Lệnh khớp cho bước 1 ms tiếp theo. */
  update(): JointCommand {
    const { action, defaultPose } = this.#config;
    return makeCommand(this.#filters.map((f, i) => f.next(this.#action[i]! * action.scale + defaultPose[i]!)), this.#config);
  }
}
