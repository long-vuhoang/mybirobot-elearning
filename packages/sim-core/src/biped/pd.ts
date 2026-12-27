import { MYBIPEDAL } from './config.ts';
import type { PolicyConfig } from './policyConfig.ts';
import type { JointCommand } from './types.ts';

/** Công thức PD: lò xo kéo về góc muốn, giảm chấn hãm bớt dao động. Bài 3 dùng lại hàm này. */
export function pdTorque(target: number, position: number, velocity: number, kp: number, kd: number, limit = Infinity): number {
  const torque = kp * (target - position) - kd * velocity;
  return Math.max(-limit, Math.min(limit, torque));
}

export function makeCommand(position: ArrayLike<number>, gains: Pick<PolicyConfig, 'kp' | 'kd'>): JointCommand {
  return { position: Float64Array.from(position), kp: Float64Array.from(gains.kp), kd: Float64Array.from(gains.kd) };
}

/** Đưa các khớp từ tư thế hiện tại sang tư thế đích, từ từ trong poseRampSeconds giây. */
export class PoseController {
  #start: Float64Array;
  #target: ArrayLike<number>;
  #gains: Pick<PolicyConfig, 'kp' | 'kd'>;
  #elapsed = 0;

  constructor(start: ArrayLike<number>, target: ArrayLike<number>, gains: Pick<PolicyConfig, 'kp' | 'kd'>) {
    this.#start = Float64Array.from(start);
    this.#target = target;
    this.#gains = gains;
  }

  update(dt: number): JointCommand {
    this.#elapsed += dt;
    const k = Math.min(1, this.#elapsed / MYBIPEDAL.poseRampSeconds);
    return makeCommand(this.#start.map((q, i) => q * (1 - k) + this.#target[i]! * k), this.#gains);
  }
}
