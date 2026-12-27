import type { MainModule, MjData, MjModel } from '@mujoco/mujoco';
import {
  RobotError,
  type Arm, type ArmChoice, type Command, type CommandResult, type Point, type RobotState, type Scene,
} from 'mybirobot-sdk';
import { pdTorque } from '../biped/pd.ts';
import { seededRandom, type Random } from '../random.ts';
import { idOf, TICK_SECONDS, ticksFor, waitFor, type Motion, type SimRobot } from '../simRobot.ts';
import { ARM_JOINTS, ArmKinematics, URDF_JOINTS, type Vector3 } from './kinematics.ts';
import { buildArmsXml, OBJECT_SHAPES, TABLE_TOP } from './scene.ts';

const ARMS: readonly Arm[] = ['left', 'right'];
const DRIVEN = [...ARM_JOINTS, 'gripper'] as const;
const GRIPPER = ARM_JOINTS.length;
/** Tay phải là ảnh gương của tay trái. */
const MIRROR = [1, -1, -1, 1, 1, -1, -1];

/** Thông số động cơ theo assets/mybimanual.py. */
const KP = [80, 80, 40, 60, 40, 20, 20, 5];
const KD = [5, 5, 1.5, 5, 2.1, 1.1, 0.95, 0.45];
const TORQUE_LIMIT = [17, 17, 5.5, 14, 14, 5.5, 5.5, 1];

const GRIPPER_OPEN = 0;
const GRIPPER_CLOSED = 1.82;
const EMPTY_GRIP_ANGLE = 1.78;
const GRIPPER_SECONDS = 0.7;

const REST_JOINTS = [0.8, -0.15, 0, -2.25, 0, 0, 0];
const READY_JOINTS_GUESS = [0.34, -0.2, 0.23, -2.0, 0.3, -0.23, -0.2];
const READY_POINT = { x: 0.3, y: 0.17, z: 0.17 };
const TRAVEL_HEIGHT = 0.12;
const LIFT_FIRST_DISTANCE = 0.02;
const GRIPPER_SPEED = 0.18;
const JOINT_SPEED = 1.2;
const REACH_TOLERANCE = 0.008;
const TRAVEL_TOLERANCE = 0.03;
const SEARCH_ITERATIONS = 300;
const TRACK_ITERATIONS = 4;
/** Seed khác 0 xê dịch vật một chút, để chương trình ghi cứng tọa độ dễ bị lộ. */
const OBJECT_SHIFT = 0.012;

type PerArm<T> = Partial<Record<Arm, T>>;

const smooth = (k: number): number => k * k * (3 - 2 * k);
const distance = (a: Vector3, b: Vector3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const toWorld = (p: Point): Vector3 => [p.x, p.y, p.z + TABLE_TOP];
const toTable = (p: Vector3): Point => ({ x: p[0], y: p[1], z: p[2] - TABLE_TOP });
const chosenArms = (choice: ArmChoice): readonly Arm[] => (choice === 'both' ? ARMS : [choice]);
const armLabel = (arm: Arm): string => (arm === 'left' ? 'trái' : 'phải');

interface ArmUnit {
  qpos: number[];
  dof: number[];
  ctrl: number[];
  site: number;
  kinematics: ArmKinematics;
  target: number[];
  /** Điểm tay kẹp đang bám theo, null khi học sinh vừa xoay từng khớp. */
  tracked: Vector3 | null;
}

export class ArmsRobot implements SimRobot {
  readonly model: MjModel;
  readonly data: MjData;
  #mj: MainModule;
  #units: Record<Arm, ArmUnit>;
  #ready: Record<Arm, number[]>;
  #objects: Map<string, { body: number; type: keyof typeof OBJECT_SHAPES }>;
  #stepsPerTick: number;
  #started = false;

  constructor(mujoco: MainModule, robotXml: string, scene: Scene) {
    this.#mj = mujoco;
    this.model = mujoco.MjModel.from_xml_string(buildArmsXml(robotXml, scene.objects ?? []));
    this.data = new mujoco.MjData(this.model);
    this.#stepsPerTick = Math.round(TICK_SECONDS / this.model.opt.timestep);
    this.#units = { left: this.#createUnit('left'), right: this.#createUnit('right') };
    this.#ready = { left: this.#findReadyPose('left'), right: this.#findReadyPose('right') };
    this.#objects = new Map((scene.objects ?? []).map((o) => [o.name, { body: idOf(mujoco, this.model, 'body', `object_${o.name}`), type: o.type }]));
  }

  reset(seed: number): void {
    this.#mj.mj_resetData(this.model, this.data);
    const random = seededRandom(seed);
    const qpos = this.data.qpos;
    for (const arm of ARMS) {
      const unit = this.#units[arm];
      unit.target = [...REST_JOINTS.map((q, i) => (arm === 'right' ? q * MIRROR[i]! : q)), GRIPPER_OPEN];
      unit.tracked = null;
      unit.qpos.forEach((address, i) => { qpos[address] = unit.target[i]! + (random() * 2 - 1) * (i < GRIPPER ? 0.02 : 0); });
    }
    if (seed !== 0) this.#shiftObjects(random);
    this.#started = false;
    this.#mj.mj_forward(this.model, this.data);
  }

  async tick(): Promise<void> {
    for (let i = 0; i < this.#stepsPerTick; i++) {
      this.#applyMotors();
      this.#mj.mj_step(this.model, this.data);
    }
  }

  execute({ name, args }: Command): Motion | object {
    const number = (key: string): number => args[key] as number;
    const arms = chosenArms((args['arm'] ?? 'both') as ArmChoice);
    if (name !== 'start' && name !== 'getState' && name !== 'getObject' && name !== 'wait') this.#requireStarted();
    switch (name) {
      case 'start': return this.#start();
      case 'home': return this.#goHome();
      case 'wait': return waitFor(number('seconds'));
      case 'getState': return this.state();
      case 'getObject': return this.#objectCenter(args['name'] as string);
      case 'moveGripper': return this.#moveToPoint(arms, { x: number('x'), y: number('y'), z: number('z') });
      case 'moveGripperTo': return this.#moveToObject(arms, args['object'] as string, number('above'));
      case 'moveGripperBy': return this.#moveBy(arms, number('dx'), number('dy'), number('dz'));
      case 'closeGripper': return this.#setGripper(arms, GRIPPER_CLOSED);
      case 'openGripper': return this.#setGripper(arms, GRIPPER_OPEN);
      case 'wave': return this.#wave(arms);
      case 'setJoint': return this.#moveJoints({ [args['joint'] as string]: number('angle') });
      case 'setPose': return this.#moveJoints(args['pose'] as Record<string, number>);
      default: throw new RobotError('WRONG_ROBOT', `Robot tay không có lệnh "${name}".`);
    }
  }

  state(): RobotState {
    const qpos = this.data.qpos;
    const joints: Record<string, number> = {};
    for (const arm of ARMS) ARM_JOINTS.forEach((joint, i) => { joints[`${arm}_${joint}`] = qpos[this.#units[arm].qpos[i]!]; });
    const gripper = (arm: Arm) => ({ position: toTable(this.#gripperPosition(arm)), closed: this.#units[arm].target[GRIPPER] === GRIPPER_CLOSED, holding: this.#isHolding(arm) });
    return {
      robot: 'arms', time: this.data.time, position: { x: 0, y: 0, z: 0 }, heading: 0, tilt: 0, velocity: { vx: 0, vy: 0, wz: 0 }, fell: false,
      joints, grippers: { left: gripper('left'), right: gripper('right') },
    };
  }

  objectCenters(): Record<string, Point> {
    return Object.fromEntries([...this.#objects.keys()].map((name) => [name, this.#objectCenter(name)]));
  }

  commandedVelocity(): { vx: number; wz: number } { return { vx: 0, wz: 0 }; }

  dispose(): void {
    for (const arm of ARMS) this.#units[arm].kinematics.dispose();
    this.data.delete();
    this.model.delete();
  }

  #createUnit(arm: Arm): ArmUnit {
    const joints = DRIVEN.map((joint) => idOf(this.#mj, this.model, 'joint', `${arm}_${URDF_JOINTS[joint]}`));
    return {
      qpos: joints.map((id) => this.model.jnt_qposadr[id]),
      dof: joints.map((id) => this.model.jnt_dofadr[id]),
      ctrl: DRIVEN.map((joint) => idOf(this.#mj, this.model, 'actuator', `${arm}_${URDF_JOINTS[joint]}`)),
      site: idOf(this.#mj, this.model, 'site', `${arm}_tcp`),
      kinematics: new ArmKinematics(this.#mj, this.model, arm),
      target: [],
      tracked: null,
    };
  }

  #shiftObjects(random: Random): void {
    for (const { body } of this.#objects.values()) {
      const address = this.model.jnt_qposadr[this.model.body_jntadr[body]];
      this.data.qpos[address] += (random() * 2 - 1) * OBJECT_SHIFT;
      this.data.qpos[address + 1] += (random() * 2 - 1) * OBJECT_SHIFT;
    }
  }

  #readyPoint(arm: Arm): Vector3 {
    return toWorld({ ...READY_POINT, y: arm === 'left' ? READY_POINT.y : -READY_POINT.y });
  }

  #findReadyPose(arm: Arm): number[] {
    const guess = READY_JOINTS_GUESS.map((q, i) => (arm === 'right' ? q * MIRROR[i]! : q));
    return this.#units[arm].kinematics.solve(guess, this.#readyPoint(arm), SEARCH_ITERATIONS).joints;
  }

  #applyMotors(): void {
    const { qpos, qvel, ctrl, qfrc_bias: bias } = this.data;
    for (const arm of ARMS) {
      const { target, qpos: q, dof, ctrl: motors } = this.#units[arm];
      for (let i = 0; i < DRIVEN.length; i++) {
        const gravity = i < GRIPPER ? bias[dof[i]!] : 0;
        const torque = pdTorque(target[i]!, qpos[q[i]!], qvel[dof[i]!], KP[i]!, KD[i]!) + gravity;
        ctrl[motors[i]!] = Math.min(TORQUE_LIMIT[i]!, Math.max(-TORQUE_LIMIT[i]!, torque));
      }
    }
  }

  #requireStarted(): void {
    if (!this.#started) throw new RobotError('NOT_STARTED', 'Robot chưa khởi động. Hãy đặt lệnh "Khởi động" (start) lên đầu.');
  }

  *#start(): Motion {
    if (this.#started) throw new RobotError('NOT_ALLOWED', 'Robot đã khởi động rồi.');
    this.#started = true;
    yield* this.#goHome();
  }

  *#goHome(): Motion {
    yield* this.#interpolateJoints({ left: this.#ready.left, right: this.#ready.right });
    for (const arm of ARMS) this.#units[arm].tracked = this.#readyPoint(arm);
  }

  *#interpolateJoints(goals: PerArm<number[]>, speed = JOINT_SPEED): Motion {
    const moves = ARMS.flatMap((arm) => (goals[arm] ? [{ unit: this.#units[arm], from: this.#units[arm].target.slice(0, GRIPPER), to: goals[arm]! }] : []));
    const farthest = Math.max(...moves.flatMap(({ from, to }) => to.map((angle, i) => Math.abs(angle - from[i]!))));
    const ticks = Math.max(1, ticksFor((farthest * 1.5) / speed));
    for (const { unit } of moves) unit.tracked = null;
    for (let i = 1; i <= ticks; i++) {
      const k = smooth(i / ticks);
      for (const { unit, from, to } of moves) to.forEach((angle, j) => { unit.target[j] = from[j]! + (angle - from[j]!) * k; });
      yield;
    }
    yield* waitFor(0.3);
  }

  *#moveJoints(pose: Record<string, number>): Motion {
    const goals: PerArm<number[]> = {};
    for (const arm of ARMS) {
      if (!Object.keys(pose).some((joint) => joint.startsWith(arm))) continue;
      goals[arm] = ARM_JOINTS.map((joint, i) => pose[`${arm}_${joint}`] ?? this.#units[arm].target[i]!);
    }
    yield* this.#interpolateJoints(goals);
  }

  *#wave(arms: readonly Arm[]): Motion {
    const posture = (swing: number): PerArm<number[]> => Object.fromEntries(arms.map((arm) => {
      const left = [0, -1.8, 1.6, -1.4 + swing, 0, 0, 0];
      return [arm, left.map((q, i) => (arm === 'right' ? q * MIRROR[i]! : q))];
    }));
    yield* this.#interpolateJoints(posture(0), 2);
    for (const swing of [0.4, -0.4, 0.4, -0.4, 0]) yield* this.#interpolateJoints(posture(swing), 3);
    yield* this.#interpolateJoints(Object.fromEntries(arms.map((arm) => [arm, this.#ready[arm]])), 2);
    for (const arm of arms) this.#units[arm].tracked = this.#readyPoint(arm);
  }

  *#moveToPoint(arms: readonly Arm[], point: Point): Motion {
    if (arms.length > 1) throw new RobotError('INVALID_VALUE', 'Hai tay không thể cùng tới một điểm. Hãy chọn tay trái hoặc tay phải.');
    yield* this.#moveAlong({ [arms[0]!]: toWorld(point) });
  }

  *#moveToObject(arms: readonly Arm[], name: string, above: number): Motion {
    const { type } = this.#findObject(name);
    if (type === 'tray' && arms.length === 1) throw new RobotError('INVALID_VALUE', 'Khay phải nâng bằng hai tay. Hãy chọn "both" (cả hai tay).');
    if (type !== 'tray' && arms.length > 1) throw new RobotError('INVALID_VALUE', `Vật "${name}" chỉ cần một tay. Hãy chọn tay trái hoặc tay phải.`);
    yield* this.#moveAlong(Object.fromEntries(arms.map((arm) => {
      const point = this.#graspPoint(name, arm);
      return [arm, toWorld({ ...point, z: point.z + above })];
    })));
  }

  *#moveBy(arms: readonly Arm[], dx: number, dy: number, dz: number): Motion {
    yield* this.#restoreTracking(arms);
    yield* this.#moveAlong(Object.fromEntries(arms.map((arm) => {
      const [x, y, z] = this.#units[arm].tracked!;
      return [arm, [x + dx, y + dy, z + dz] as Vector3];
    })));
  }

  /** Nhấc lên, đi ngang rồi hạ xuống, để tay không gạt đổ đồ trên bàn. */
  *#moveAlong(goals: PerArm<Vector3>): Motion {
    const arms = ARMS.filter((arm) => goals[arm]);
    yield* this.#restoreTracking(arms);
    const routes = arms.map((arm) => ({ arm, points: this.#planRoute(this.#units[arm].tracked!, goals[arm]!) }));
    for (const { arm, points } of routes) this.#checkReachable(arm, points);
    for (let leg = 0; leg < 3; leg++) yield* this.#followLeg(routes.map(({ arm, points }) => ({ arm, from: points[leg]!, to: points[leg + 1]! })));
    yield* waitFor(0.3);
  }

  #planRoute(from: Vector3, to: Vector3): [Vector3, Vector3, Vector3, Vector3] {
    const sideways = Math.hypot(to[0] - from[0], to[1] - from[1]) > LIFT_FIRST_DISTANCE;
    const height = sideways ? Math.max(from[2], to[2], TABLE_TOP + TRAVEL_HEIGHT) : from[2];
    return [from, [from[0], from[1], height], [to[0], to[1], height], to];
  }

  #checkReachable(arm: Arm, points: readonly Vector3[]): void {
    let joints: number[] = this.#units[arm].target.slice(0, GRIPPER);
    points.slice(1).forEach((point, i) => {
      const solution = this.#units[arm].kinematics.solve(joints, point, SEARCH_ITERATIONS);
      joints = solution.joints;
      if (solution.error > (i === points.length - 2 ? REACH_TOLERANCE : TRAVEL_TOLERANCE)) this.#failUnreachable(arm, points.at(-1)!);
    });
  }

  #failUnreachable(arm: Arm, point: Vector3): never {
    const { x, y, z } = toTable(point);
    const cm = (v: number): string => (v * 100).toFixed(0);
    const crossing = arm === 'left' ? y < -0.02 : y > 0.02;
    const hint = crossing ? `Điểm này nằm phía tay ${armLabel(arm === 'left' ? 'right' : 'left')}, hãy thử tay đó.` : 'Hãy chọn điểm gần giữa bàn hơn, khoảng 32 đến 40 cm phía trước robot.';
    throw new RobotError('UNREACHABLE', `Tay ${armLabel(arm)} không với tới điểm (${cm(x)}; ${cm(y)}; ${cm(z)}) cm. ${hint}`);
  }

  *#followLeg(legs: readonly { arm: Arm; from: Vector3; to: Vector3 }[]): Motion {
    const longest = Math.max(...legs.map(({ from, to }) => distance(from, to)));
    if (longest < 1e-4) return;
    const ticks = Math.max(1, ticksFor((longest * 1.5) / GRIPPER_SPEED));
    for (let i = 1; i <= ticks; i++) {
      const k = smooth(i / ticks);
      for (const { arm, from, to } of legs) this.#track(arm, from.map((v, axis) => v + (to[axis]! - v) * k) as Vector3);
      yield;
    }
  }

  #track(arm: Arm, point: Vector3): void {
    const unit = this.#units[arm];
    const { joints } = unit.kinematics.solve(unit.target.slice(0, GRIPPER), point, TRACK_ITERATIONS);
    joints.forEach((angle, i) => { unit.target[i] = angle; });
    unit.tracked = point;
  }

  *#restoreTracking(arms: readonly Arm[]): Motion {
    const lost = arms.filter((arm) => !this.#units[arm].tracked);
    if (lost.length === 0) return;
    yield* this.#interpolateJoints(Object.fromEntries(lost.map((arm) => [arm, this.#ready[arm]])));
    for (const arm of lost) this.#units[arm].tracked = this.#readyPoint(arm);
  }

  *#setGripper(arms: readonly Arm[], angle: number): Motion {
    for (const arm of arms) this.#units[arm].target[GRIPPER] = angle;
    yield* waitFor(GRIPPER_SECONDS);
    return { holding: arms.every((arm) => this.#isHolding(arm)) } satisfies Partial<CommandResult>;
  }

  #isHolding(arm: Arm): boolean {
    const { target, qpos } = this.#units[arm];
    return target[GRIPPER] === GRIPPER_CLOSED && this.data.qpos[qpos[GRIPPER]!] < EMPTY_GRIP_ANGLE;
  }

  #gripperPosition(arm: Arm): Vector3 {
    const p = this.data.site_xpos;
    const at = this.#units[arm].site * 3;
    return [p[at], p[at + 1], p[at + 2]];
  }

  #findObject(name: string): { body: number; type: keyof typeof OBJECT_SHAPES } {
    const object = this.#objects.get(name);
    if (!object) throw new RobotError('UNKNOWN_OBJECT', `Trên bàn không có vật tên "${name}". Đang có: ${[...this.#objects.keys()].join(', ') || 'không có gì'}.`);
    return object;
  }

  #objectCenter(name: string): Point {
    const at = this.#findObject(name).body * 3;
    const p = this.data.xpos;
    return toTable([p[at], p[at + 1], p[at + 2]]);
  }

  #graspPoint(name: string, arm: Arm): Point {
    const { type, body } = this.#findObject(name);
    const center = this.#objectCenter(name);
    if (type === 'cube') return center;
    const R = this.data.xmat;
    const [hx, hy, hz] = [0, arm === 'left' ? 0.15 : -0.15, 0.035];
    const row = (r: number): number => R[body * 9 + r * 3] * hx + R[body * 9 + r * 3 + 1] * hy + R[body * 9 + r * 3 + 2] * hz;
    return { x: center.x + row(0), y: center.y + row(1), z: center.z + row(2) };
  }
}
