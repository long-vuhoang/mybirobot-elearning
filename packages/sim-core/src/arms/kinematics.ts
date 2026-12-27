import type { MainModule, MjData, MjModel } from '@mujoco/mujoco';
import type { Arm } from 'mybirobot-sdk';
import { idOf } from '../simRobot.ts';

export type Vector3 = [number, number, number];

export const ARM_JOINTS = ['shoulder_pitch', 'shoulder_roll', 'shoulder_yaw', 'elbow', 'wrist_pitch', 'wrist_roll', 'wrist_yaw'] as const;

/** Tên khớp trong URDF gốc. URDF gọi vai là hip và khuỷu là knee, vì tay dùng chung thiết kế với chân. */
export const URDF_JOINTS: Record<(typeof ARM_JOINTS)[number] | 'gripper', string> = {
  shoulder_pitch: 'hip_pitch_joint', shoulder_roll: 'hip_roll_joint', shoulder_yaw: 'hip_yaw_joint', elbow: 'knee_joint',
  wrist_pitch: 'wrist_pitch_joint', wrist_roll: 'wrist_roll', wrist_yaw: 'wrist_yaw', gripper: 'gripper',
};
const ORIENTATION_WEIGHT = 0.3;
const DAMPING = 1e-4;
const MAX_STEP = 0.2;
const LIMIT_MARGIN = 0.02;
/** Tay kẹp chúc xuống 60 độ, hai ngón mở theo trục y. */
const GRASP_PITCH = Math.PI / 3;
const GRASP_AXES = graspAxes(GRASP_PITCH);

/** Ba cột của ma trận hướng tay kẹp mong muốn. */
function graspAxes(pitch: number): readonly [Vector3, Vector3, Vector3] {
  const away: Vector3 = [-Math.cos(pitch), 0, Math.sin(pitch)];
  return [[Math.sin(pitch), 0, Math.cos(pitch)], [0, 1, 0], away];
}

function addCross(out: number[], a: Vector3, b: Vector3): void {
  out[0]! += a[1] * b[2] - a[2] * b[1];
  out[1]! += a[2] * b[0] - a[0] * b[2];
  out[2]! += a[0] * b[1] - a[1] * b[0];
}

/** Giải A x = b với A đối xứng xác định dương, bằng khử Gauss tại chỗ. */
export function solveLinear(A: number[][], b: number[]): number[] {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    for (let r = i + 1; r < n; r++) {
      const factor = A[r]![i]! / A[i]![i]!;
      for (let c = i; c < n; c++) A[r]![c]! -= factor * A[i]![c]!;
      b[r]! -= factor * b[i]!;
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = b[i]!;
    for (let c = i + 1; c < n; c++) sum -= A[i]![c]! * x[c]!;
    x[i] = sum / A[i]![i]!;
  }
  return x;
}

/** Tính góc khớp để tay kẹp tới một điểm. Dùng bản sao dữ liệu riêng, không đụng tới mô phỏng đang chạy. */
export class ArmKinematics {
  #mj: MainModule;
  #model: MjModel;
  #scratch: MjData;
  #site: number;
  #qpos: number[];
  #dof: number[];
  #range: [number, number][];
  #jacobian: { position: ReturnType<typeof createBuffer>; rotation: ReturnType<typeof createBuffer> };

  constructor(mujoco: MainModule, model: MjModel, arm: Arm) {
    this.#mj = mujoco;
    this.#model = model;
    this.#scratch = new mujoco.MjData(model);
    this.#site = idOf(mujoco, model, 'site', `${arm}_tcp`);
    const joints = ARM_JOINTS.map((joint) => idOf(mujoco, model, 'joint', `${arm}_${URDF_JOINTS[joint]}`));
    this.#qpos = joints.map((id) => model.jnt_qposadr[id]);
    this.#dof = joints.map((id) => model.jnt_dofadr[id]);
    this.#range = joints.map((id) => [model.jnt_range[id * 2] + LIMIT_MARGIN, model.jnt_range[id * 2 + 1] - LIMIT_MARGIN]);
    this.#jacobian = { position: createBuffer(mujoco, 3 * model.nv), rotation: createBuffer(mujoco, 3 * model.nv) };
  }

  /** Vị trí tay kẹp (hệ thế giới) khi các khớp ở góc `joints`. */
  forward(joints: ArrayLike<number>): Vector3 {
    this.#setJoints(joints);
    const p = this.#scratch.site_xpos;
    const at = this.#site * 3;
    return [p[at], p[at + 1], p[at + 2]];
  }

  /** Bắt đầu từ `start`, trả về góc khớp và sai số vị trí còn lại (m). */
  solve(start: ArrayLike<number>, target: Vector3, iterations: number): { joints: number[]; error: number } {
    const joints = Array.from(start);
    for (let i = 0; i < iterations; i++) {
      const position = this.forward(joints);
      const error = this.#poseError(position, target);
      if (Math.hypot(...error) < 1e-4) break;
      this.#improve(joints, error);
    }
    const reached = this.forward(joints);
    return { joints, error: Math.hypot(target[0] - reached[0], target[1] - reached[1], target[2] - reached[2]) };
  }

  dispose(): void {
    this.#jacobian.position.delete();
    this.#jacobian.rotation.delete();
    this.#scratch.delete();
  }

  #setJoints(joints: ArrayLike<number>): void {
    const qpos = this.#scratch.qpos;
    this.#qpos.forEach((address, i) => { qpos[address] = joints[i]!; });
    this.#mj.mj_kinematics(this.#model, this.#scratch);
    this.#mj.mj_comPos(this.#model, this.#scratch);
  }

  #poseError(position: Vector3, target: Vector3): number[] {
    const R = this.#scratch.site_xmat;
    const at = this.#site * 9;
    const rotation = [0, 0, 0];
    for (let c = 0; c < 3; c++) addCross(rotation, [R[at + c], R[at + 3 + c], R[at + 6 + c]], GRASP_AXES[c]!);
    return [...target.map((v, i) => v - position[i]!), ...rotation.map((v) => v * 0.5 * ORIENTATION_WEIGHT)];
  }

  #improve(joints: number[], error: number[]): void {
    const { position, rotation } = this.#jacobian;
    this.#mj.mj_jacSite(this.#model, this.#scratch, position, rotation, this.#site);
    const nv = this.#model.nv;
    const jp = position.GetView();
    const jr = rotation.GetView();
    const J = [0, 1, 2, 3, 4, 5].map((row) => this.#dof.map((dof) => (row < 3 ? jp[row * nv + dof]! : ORIENTATION_WEIGHT * jr[(row - 3) * nv + dof]!)));
    const JJt = J.map((a, r) => J.map((b, c) => a.reduce((sum, v, i) => sum + v * b[i]!, r === c ? DAMPING : 0)));
    const y = solveLinear(JJt, error.slice());
    joints.forEach((angle, i) => {
      const step = J.reduce((sum, row, r) => sum + row[i]! * y[r]!, 0);
      const [min, max] = this.#range[i]!;
      joints[i] = Math.min(max, Math.max(min, angle + Math.min(MAX_STEP, Math.max(-MAX_STEP, step))));
    });
  }
}

function createBuffer(mujoco: MainModule, length: number) {
  return new mujoco.DoubleBuffer(length);
}
