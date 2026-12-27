import type { MainModule, MjData, MjModel } from '@mujoco/mujoco';
import type { Faults } from 'mybirobot-sdk';
import { seededRandom, type Random } from '../random.ts';
import { idOf } from '../simRobot.ts';
import { JOINT_COUNT, MYBIPEDAL } from './config.ts';
import { pdTorque } from './pd.ts';
import type { PolicyConfig } from './policyConfig.ts';
import type { JointCommand, RobotState } from './types.ts';

const HANG_HEIGHT = 0.45;
const RELEASE_HEIGHT = 0.36;
const LOWER_SPEED = 0.1;

export interface BodyTruth { x: number; y: number; height: number; yaw: number; uprightness: number; vx: number; vy: number; wz: number }

/** left_ankle_pitch_joint → left_ankle */
export const studentJointName = (joint: string): string => joint.replace('_joint', '').replace('ankle_pitch', 'ankle');

/** Thân robot chân trong MuJoCo, kèm các lỗi cố ý. */
export class BipedBody {
  readonly model: MjModel;
  readonly data: MjData;
  #mj: MainModule;
  #config: PolicyConfig;
  #faults: Faults;
  #random: Random = seededRandom(0);
  #qpos: number[] = [];
  #qvel: number[] = [];
  #ctrl: number[] = [];
  #base: number;
  #offset: number[];
  #delayed: Float64Array[] = [];
  #hang: 'held' | 'lowering' | 'free' = 'free';
  #hangHeight = HANG_HEIGHT;

  constructor(mujoco: MainModule, modelXml: string, config: PolicyConfig, faults: Faults) {
    this.#mj = mujoco;
    this.#config = config;
    this.#faults = faults;
    this.model = mujoco.MjModel.from_xml_string(modelXml);
    this.data = new mujoco.MjData(this.model);
    for (const name of config.joints) {
      const joint = idOf(mujoco, this.model, 'joint', name);
      this.#qpos.push(this.model.jnt_qposadr[joint]);
      this.#qvel.push(this.model.jnt_dofadr[joint]);
      this.#ctrl.push(idOf(mujoco, this.model, 'actuator', name));
    }
    this.#base = idOf(mujoco, this.model, 'body', 'base_link');
    this.#offset = config.joints.map((name) => faults.jointOffset[studentJointName(name)] ?? 0);
    this.model.body_mass[this.#base] += faults.extraMass;
    if (faults.friction !== 1) {
      const friction = this.model.geom_friction;
      for (let i = 0; i < friction.length; i += 3) friction[i] = faults.friction;
    }
  }

  reset(seed: number, suspended: boolean): void {
    this.#random = seededRandom(seed);
    this.#delayed = [];
    this.#hang = suspended ? 'held' : 'free';
    this.#hangHeight = HANG_HEIGHT;
    this.#mj.mj_resetData(this.model, this.data);
    const qpos = this.data.qpos;
    qpos[2] = suspended ? HANG_HEIGHT : RELEASE_HEIGHT;
    this.#qpos.forEach((address, i) => { qpos[address] = (suspended ? 0 : this.#config.defaultPose[i]!) + this.#noise(0.03); });
    this.#mj.mj_forward(this.model, this.data);
  }

  readState(): RobotState {
    const { qpos, qvel, xmat } = this.data;
    const r = this.#base * 9;
    const n = this.#faults.sensorNoise;
    return {
      jointPosition: Float64Array.from(this.#qpos, (a, i) => qpos[a] + this.#offset[i]! + this.#noise(0.01 * n)),
      jointVelocity: Float64Array.from(this.#qvel, (a) => qvel[a] + this.#noise(1.5 * n)),
      angularVelocity: [qvel[3] + this.#noise(0.2 * n), qvel[4] + this.#noise(0.2 * n), qvel[5] + this.#noise(0.2 * n)],
      projectedGravity: [-xmat[r + 6] + this.#noise(0.05 * n), -xmat[r + 7] + this.#noise(0.05 * n), -xmat[r + 8] + this.#noise(0.05 * n)],
    };
  }

  readTruth(): BodyTruth {
    const { qpos, qvel, xmat } = this.data;
    const m = (row: number, col: number): number => xmat[this.#base * 9 + row * 3 + col];
    const local = (col: number): number => m(0, col) * qvel[0] + m(1, col) * qvel[1] + m(2, col) * qvel[2];
    return { x: qpos[0], y: qpos[1], height: qpos[2], yaw: Math.atan2(m(1, 0), m(0, 0)), uprightness: m(2, 2), vx: local(0), vy: local(1), wz: qvel[5] };
  }

  /** Gửi lệnh khớp và tiến đúng một bước điều khiển 1 ms. */
  step(command: JointCommand): void {
    this.#delayed.push(command.position);
    const target = this.#delayed.length > this.#faults.delayMs ? this.#delayed.shift()! : this.#delayed[0]!;
    const { qpos, qvel, ctrl } = this.data;
    for (let i = 0; i < JOINT_COUNT; i++) {
      ctrl[this.#ctrl[i]!] = pdTorque(
        target[i]!, qpos[this.#qpos[i]!] + this.#offset[i]!, qvel[this.#qvel[i]!],
        command.kp[i]! * this.#faults.kpScale, command.kd[i]!, this.#config.torqueLimit[i]! * this.#faults.torqueScale,
      );
    }
    this.#mj.mj_step(this.model, this.data);
    if (this.#hang !== 'free') this.#holdBase();
  }

  lowerToFloor(): void {
    if (this.#hang === 'held') this.#hang = 'lowering';
  }

  dispose(): void {
    this.data.delete();
    this.model.delete();
  }

  /** Dây treo giữ thân thẳng đứng; khi hạ, thả ra lúc bàn chân chạm sàn. */
  #holdBase(): void {
    if (this.#hang === 'lowering') {
      if (this.data.ncon > 0) { this.#hang = 'free'; return; }
      this.#hangHeight -= LOWER_SPEED * MYBIPEDAL.controlDt;
    }
    const { qpos, qvel } = this.data;
    qpos.set([0, 0, this.#hangHeight, 1, 0, 0, 0], 0);
    qvel.fill(0, 0, 6);
  }

  #noise(amplitude: number): number {
    return amplitude === 0 ? 0 : (this.#random() * 2 - 1) * amplitude;
  }
}
