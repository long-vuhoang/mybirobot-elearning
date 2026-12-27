/** Cảm biến robot chân. Mảng khớp theo thứ tự `joints` trong walk_policy.json. */
export interface RobotState {
  jointPosition: Float64Array;
  jointVelocity: Float64Array;
  /** Vận tốc góc của thân, trong hệ trục của thân (rad/s). */
  angularVelocity: [number, number, number];
  /** Hướng trọng lực trong hệ trục của thân. Đứng thẳng là [0, 0, -1]. */
  projectedGravity: [number, number, number];
}
export interface JointCommand { position: Float64Array; kp: Float64Array; kd: Float64Array }
export interface VelocityCommand { vx: number; vy: number; wz: number }
