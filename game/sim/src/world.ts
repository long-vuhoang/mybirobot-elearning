/** Một robot trong một cảnh, tính bằng MuJoCo. Chỉ lo vật lý: không biết policy, không biết luật chơi. */
import type { MainModule, MjData, MjModel } from '@mujoco/mujoco';
import type { Outfit, RobotSpec, Triple } from './robots.ts';

/** Policy nghĩ 50 lần mỗi giây. */
export const STEP_SECONDS = 0.02;
export interface Box { center: Triple; half: Triple }
export interface Start { height: number; /** w, x, y, z. Không cần chuẩn hóa. */ quat: readonly number[]; joints: readonly number[]; xy?: readonly [number, number] }

const boxXml = ({ center, half }: Box, i: number): string => `<geom name="box_${i}" type="box" pos="${center.join(' ')}" size="${half.join(' ')}"/>`;
/** Đặt mặt sàn, hoặc các bục thay cho mặt sàn, vào mô hình robot. */
export const sceneXml = (robotXml: string, boxes?: readonly Box[]): string => robotXml.replace('<worldbody>', () => `<worldbody>${boxes ? boxes.map(boxXml).join('') : '<geom name="floor" type="plane" size="0 0 1"/>'}`);

export class World {
  readonly robot: RobotSpec;
  readonly outfit: Outfit;
  readonly model: MjModel;
  readonly data: MjData;
  /** Lực chạm của từng thân ở bước vật lý cuối, N. */
  readonly #force: Float64Array;
  readonly #mj: MainModule;
  readonly #wrench: InstanceType<MainModule['DoubleBuffer']>;
  readonly #qpos: number[];
  readonly #qvel: number[];
  readonly #motor: number[];
  readonly #base: number;
  readonly #feet: number[];
  /** Thân này thuộc bàn chân nào: 0, 1, hoặc -1 là không phải bàn chân. */
  readonly #footOf: number[];
  readonly #substeps: number;
  /** Tên các thân, theo thứ tự trong poses(). Không có mặt đất. */
  readonly bodies: string[];

  constructor(mujoco: MainModule, robot: RobotSpec, outfit: Outfit, robotXml: string, boxes?: readonly Box[]) {
    this.#mj = mujoco;
    this.robot = robot;
    this.outfit = outfit;
    this.model = mujoco.MjModel.from_xml_string(sceneXml(robotXml, boxes));
    this.data = new mujoco.MjData(this.model);
    this.#wrench = new mujoco.DoubleBuffer(6);
    const { model } = this, { mjOBJ_JOINT, mjOBJ_ACTUATOR, mjOBJ_BODY } = mujoco.mjtObj;
    const id = (type: { value: number }, name: string): number => { const found = mujoco.mj_name2id(model, type.value, name); if (found < 0) throw new Error(`Mô hình robot thiếu "${name}"`); return found; };
    const joints = robot.joints.map((name) => id(mjOBJ_JOINT, name));
    this.#qpos = joints.map((joint) => model.jnt_qposadr[joint]);
    this.#qvel = joints.map((joint) => model.jnt_dofadr[joint]);
    this.#motor = robot.joints.map((name) => id(mjOBJ_ACTUATOR, name));
    this.#base = id(mjOBJ_BODY, robot.base);
    this.#feet = robot.feet.map((name) => id(mjOBJ_BODY, name));
    const names = Array.from({ length: model.nbody }, (_, body) => mujoco.mj_id2name(model, mjOBJ_BODY.value, body));
    this.bodies = names.slice(1);
    this.#footOf = names.map((name) => robot.footParts.findIndex((part) => part.test(name)));
    this.#force = new Float64Array(model.nbody);
    this.#substeps = Math.round(STEP_SECONDS / model.opt.timestep);
    this.reset({ height: outfit.standHeight, quat: [1, 0, 0, 0], joints: robot.stand });
  }

  reset({ height, quat, joints, xy = [0, 0] }: Start): void {
    this.#mj.mj_resetData(this.model, this.data);
    const { qpos } = this.data, long = Math.hypot(...quat);
    qpos.set([...xy, height, ...quat.map((one) => one / long)]);
    this.#qpos.forEach((at, i) => { qpos[at] = joints[i]!; });
    this.refresh();
  }
  /** Tính lại mọi thứ suy ra từ vị trí và vận tốc, sau khi đặt lại chúng bằng tay. */
  refresh(): void { this.#force.fill(0); this.#mj.mj_forward(this.model, this.data); }

  /** Tiến 20 ms, kéo các khớp về phía góc đặt. */
  step(target: readonly number[]): void {
    const { model, data, robot } = this, mj = this.#mj;
    for (let k = 0; k < this.#substeps; k++) {
      // Các mảng này trỏ thẳng vào bộ nhớ của MuJoCo. Bộ nhớ có thể dời chỗ sau mỗi lần tính, nên lần nào cũng lấy lại.
      const { qpos, qvel, ctrl } = data;
      for (let i = 0; i < target.length; i++) {
        const torque = robot.kp[i]! * (target[i]! - qpos[this.#qpos[i]!]) - robot.kd[i]! * qvel[this.#qvel[i]!], most = robot.effort[i]!;
        ctrl[this.#motor[i]!] = Math.max(-most, Math.min(most, torque));
      }
      mj.mj_step(model, data);
    }
    this.#readForces();
  }

  /** Những gì cảm biến trên robot thật cũng đo được, dùng làm đầu vào của policy. */
  sense(): { spin: number[]; gravity: number[]; joints: number[]; speeds: number[] } {
    const { qpos, qvel, xmat } = this.data, r = this.#base * 9;
    return { spin: [qvel[3], qvel[4], qvel[5]], gravity: [-xmat[r + 6], -xmat[r + 7], -xmat[r + 8]], joints: this.#qpos.map((at) => qpos[at]), speeds: this.#qvel.map((at) => qvel[at]) };
  }
  get time(): number { return this.data.time; }
  get position(): Triple { const { qpos } = this.data; return [qpos[0], qpos[1], qpos[2]]; }
  get velocity(): Triple { const { qvel } = this.data; return [qvel[0], qvel[1], qvel[2]]; }
  get yaw(): number { const { xmat } = this.data, r = this.#base * 9; return Math.atan2(xmat[r + 3], xmat[r]); }
  /** 1 là thân thẳng đứng, 0 là nằm ngang. */
  get upright(): number { return this.data.xmat[this.#base * 9 + 8]; }
  /** Lực chạm của bàn chân trái và phải, N. */
  get footForce(): [number, number] { const sum = [0, 0] as [number, number]; this.#footOf.forEach((foot, body) => { if (foot >= 0) sum[foot]! += this.#force[body]!; }); return sum; }

  /** Có phần nào ngoài bàn chân chạm đất không. Hai chân chạm nhau thì không tính. */
  bodyDown(): boolean {
    return this.#contacts().some(([, first, second, dist]) => Math.min(first, second) === 0 && this.#footOf[Math.max(first, second)]! < 0 && dist < 0);
  }
  /** Chỗ đứng của từng thân để vẽ, mỗi thân bảy số: x y z qw qx qy qz. */
  poses(): Float32Array { const { xpos, xquat } = this.data; return Float32Array.from(this.bodies.flatMap((_, i) => [...xpos.subarray(3 * i + 3, 3 * i + 6), ...xquat.subarray(4 * i + 4, 4 * i + 8)])); }
  /** Các điểm thấp nhất của hai bàn chân, tính theo hệ của cảnh. */
  soles(): Triple[] {
    const { xpos, xmat } = this.data, { soles, drop } = this.outfit;
    return this.#feet.flatMap((body, side) => soles.map(([x, y, z]): Triple => {
      const at = (row: number): number => xpos[body * 3 + row] + xmat[body * 9 + row * 3] * x + xmat[body * 9 + row * 3 + 1] * (side ? -y : y) + xmat[body * 9 + row * 3 + 2] * z;
      return [at(0), at(1), at(2) - drop];
    }));
  }

  dispose(): void { this.#wrench.delete(); this.data.delete(); this.model.delete(); }

  /** [số thứ tự, thân thứ nhất, thân thứ hai, khoảng cách] của từng chỗ chạm. */
  #contacts(): [number, number, number, number][] {
    const { contact, ncon } = this.data, bodies = this.model.geom_bodyid;
    // Mỗi lần lấy ra là một đối tượng của WASM, phải tự xóa, không thì rò bộ nhớ.
    try { return Array.from({ length: ncon }, (_, i) => { const one = contact.get(i)!; try { return [i, bodies[one.geom1], bodies[one.geom2], one.dist]; } finally { one.delete(); } }); } finally { contact.delete(); }
  }
  #readForces(): void {
    this.#force.fill(0);
    for (const [i, first, second] of this.#contacts()) {
      this.#mj.mj_contactForce(this.model, this.data, i, this.#wrench);
      const push = Math.abs(this.#wrench.GetView()[0]);
      this.#force[first]! += push;
      this.#force[second]! += push;
    }
  }
}
