import { RobotError, wrapAngle, type Command, type GoalReading, type RobotState as PublicState, type Scene } from 'mybirobot-sdk';
import type { MainModule, MjData, MjModel } from '@mujoco/mujoco';
import { TICK_SECONDS, ticksFor, waitFor, type Motion, type SimRobot } from '../simRobot.ts';
import { BipedBody, studentJointName } from './body.ts';
import { MYBIPEDAL } from './config.ts';
import { resolveFaults } from './faults.ts';
import { makeCommand, PoseController } from './pd.ts';
import { StateMachine, type RobotMode } from './stateMachine.ts';
import type { VelocityCommand } from './types.ts';
import { WalkController, type WalkPolicy } from './walk.ts';

const STEPS_PER_TICK = Math.round(TICK_SECONDS / MYBIPEDAL.controlDt);
const STILL: VelocityCommand = { vx: 0, vy: 0, wz: 0 };
const CRUISE_SPEED = 0.5;
const TURN_RATE = 0.5;
const STOPPING_DISTANCE = 0.04;
const STOPPING_ANGLE = 0.09;
const HEADING_TOLERANCE = 0.08;
const STEER_GAIN = 1.5;
const MAX_STEER = 0.4;
const MAX_TURN_CORRECTIONS = 3;
const MAX_PLAN_DRIFT = 0.35;
const SETTLE_SECONDS = 0.6;
const JOINT_SPEED = 1;

interface Plan { x: number; y: number; yaw: number }

export class BipedRobot implements SimRobot {
  #body: BipedBody;
  #policy: WalkPolicy;
  #scene: Scene;
  #machine = new StateMachine('idle');
  #pose: PoseController | null = null;
  #walk: WalkController | null = null;
  #jointTarget: Float64Array | null = null;
  #velocity: VelocityCommand = STILL;
  #stepsSinceThink = 0;
  #stepsPerThought: number;
  #fell = false;
  #plan: Plan | null = null;

  constructor(mujoco: MainModule, modelXml: string, policy: WalkPolicy, scene: Scene) {
    this.#policy = policy;
    this.#scene = scene;
    this.#body = new BipedBody(mujoco, modelXml, policy.config, resolveFaults(scene.faults));
    this.#stepsPerThought = 1000 / policy.config.policyHz;
  }

  get model(): MjModel { return this.#body.model; }
  get data(): MjData { return this.#body.data; }

  reset(seed: number): void {
    this.#body.reset(seed, true);
    this.#machine = new StateMachine('idle');
    this.#pose = null;
    this.#walk = null;
    this.#jointTarget = null;
    this.#velocity = STILL;
    this.#stepsSinceThink = 0;
    this.#fell = false;
    this.#plan = null;
  }

  async tick(): Promise<void> {
    for (let i = 0; i < STEPS_PER_TICK; i++) this.#body.step(await this.#nextJointCommand());
    if (this.#scene.suspended) return;
    const { height, uprightness } = this.#body.readTruth();
    const onFloor = this.#machine.mode === 'walk' || this.#machine.mode === 'stand';
    this.#fell = onFloor && (height < MYBIPEDAL.fall.minHeight || uprightness < MYBIPEDAL.fall.minUprightness);
  }

  execute({ name, args }: Command): Motion | object {
    const number = (key: string): number => args[key] as number;
    switch (name) {
      case 'start': return this.#start();
      case 'wait': return waitFor(number('seconds'));
      case 'getState': return this.state();
      case 'getGoal': return this.#readGoal();
      case 'setVelocity': this.#setVelocity({ vx: number('vx'), vy: number('vy'), wz: number('wz') }); return {};
      case 'stop': return this.#stop();
      case 'moveBy': return this.#moveBy(number('distance'));
      case 'turnBy': return this.#turnBy(number('angle'));
      case 'setJoint': return this.#moveJoints({ [args['joint'] as string]: number('angle') });
      case 'setPose': return this.#moveJoints(args['pose'] as Record<string, number>);
      default: throw new RobotError('WRONG_ROBOT', `Robot chân không có lệnh "${name}".`);
    }
  }

  state(): PublicState {
    const truth = this.#body.readTruth();
    const joints = this.#body.readState().jointPosition;
    return {
      robot: 'biped', time: this.data.time, position: { x: truth.x, y: truth.y, z: truth.height }, heading: truth.yaw,
      tilt: Math.acos(Math.max(-1, Math.min(1, truth.uprightness))), velocity: { vx: truth.vx, vy: truth.vy, wz: truth.wz }, fell: this.#fell,
      joints: Object.fromEntries(this.#policy.config.joints.map((joint, i) => [studentJointName(joint), joints[i]!])), grippers: null,
    };
  }

  commandedVelocity(): { vx: number; wz: number } { return this.#velocity; }
  dispose(): void { this.#body.dispose(); }

  async #nextJointCommand(): Promise<ReturnType<typeof makeCommand>> {
    const { config } = this.#policy;
    if (this.#walk) {
      if (this.#stepsSinceThink % this.#stepsPerThought === 0) {
        await this.#walk.think(this.#body.readState(), this.#velocity, this.#stepsPerThought * MYBIPEDAL.controlDt);
      }
      this.#stepsSinceThink++;
      return this.#walk.update();
    }
    if (this.#jointTarget) return makeCommand(this.#jointTarget, config);
    if (this.#pose) return this.#pose.update(MYBIPEDAL.controlDt);
    return makeCommand(config.defaultPose, { kp: config.kp.map(() => 0), kd: config.kd.map(() => 0) });
  }

  #enter(mode: RobotMode): void {
    this.#machine.enter(mode);
    const { config } = this.#policy;
    const state = this.#body.readState();
    this.#pose = mode === 'zero' ? new PoseController(state.jointPosition, config.defaultPose.map(() => 0), config)
      : mode === 'stand' ? new PoseController(state.jointPosition, config.defaultPose, config) : null;
    this.#walk = mode === 'walk' ? new WalkController(this.#policy, state) : null;
    this.#stepsSinceThink = 0;
  }

  *#start(): Motion {
    if (this.#machine.mode !== 'idle') throw new RobotError('NOT_ALLOWED', 'Robot đã khởi động rồi.');
    this.#enter('zero');
    yield* waitFor(this.#scene.suspended ? MYBIPEDAL.poseRampSeconds : 0.5);
    if (this.#scene.suspended) return;
    this.#enter('stand');
    yield* waitFor(MYBIPEDAL.poseRampSeconds);
    this.#body.lowerToFloor();
    yield* waitFor(1.5);
    this.#enter('walk');
    yield* waitFor(1);
  }

  #requireWalking(): void {
    if (this.#scene.suspended) throw new RobotError('NOT_ALLOWED', 'Robot đang treo trên dây nên không đi được. Bài này chỉ tập xoay khớp.');
    if (this.#machine.mode !== 'walk') throw new RobotError('NOT_STARTED', 'Robot chưa khởi động. Hãy đặt lệnh "Khởi động" (start) lên đầu.');
  }

  #setVelocity(velocity: VelocityCommand): void {
    this.#requireWalking();
    this.#plan = null;
    this.#velocity = velocity;
  }

  *#stop(): Motion {
    this.#setVelocity(STILL);
    yield* waitFor(SETTLE_SECONDS);
  }

  *#settle(): Motion {
    this.#velocity = STILL;
    yield* waitFor(SETTLE_SECONDS);
  }

  /** Chỗ robot đáng lẽ đang đứng. Nhớ lại để sai số của lệnh trước được bù ở lệnh sau. */
  #currentPlan(): Plan {
    const { x, y, yaw } = this.#body.readTruth();
    const drifted = this.#plan && (Math.hypot(x - this.#plan.x, y - this.#plan.y) > MAX_PLAN_DRIFT || Math.abs(wrapAngle(yaw - this.#plan.yaw)) > MAX_PLAN_DRIFT);
    return this.#plan && !drifted ? this.#plan : { x, y, yaw };
  }

  *#moveBy(distance: number): Motion {
    this.#requireWalking();
    const { x, y, yaw } = this.#currentPlan();
    const direction = Math.sign(distance);
    const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
    const deadline = ticksFor(8 + Math.abs(distance) * 8);
    for (let i = 0; ; i++) {
      const now = this.#body.readTruth();
      const along = (now.x - x) * cos + (now.y - y) * sin;
      const aside = -(now.x - x) * sin + (now.y - y) * cos;
      if ((distance - along) * direction <= STOPPING_DISTANCE) break;
      if (i > deadline) throw new RobotError('TIMEOUT', 'Robot không đi được tới nơi. Có thể sàn quá trơn hoặc robot bị lỗi.');
      const steer = Math.max(-MAX_STEER, Math.min(MAX_STEER, -aside * STEER_GAIN)) * direction;
      this.#velocity = { vx: direction * CRUISE_SPEED, vy: 0, wz: this.#turnToward(yaw + steer) };
      yield;
    }
    yield* this.#settle();
    this.#plan = { x: x + distance * cos, y: y + distance * sin, yaw };
  }

  *#turnBy(angle: number): Motion {
    this.#requireWalking();
    const plan = this.#currentPlan();
    let remaining = angle + wrapAngle(plan.yaw - this.#body.readTruth().yaw);
    let previous = this.#body.readTruth().yaw;
    const deadline = ticksFor(10 + Math.abs(angle) * 10);
    let ticks = 0;
    for (let attempt = 0; attempt < MAX_TURN_CORRECTIONS && Math.abs(remaining) > STOPPING_ANGLE; attempt++) {
      const direction = Math.sign(remaining);
      while (remaining * direction > STOPPING_ANGLE / 2) {
        if (ticks++ > deadline) throw new RobotError('TIMEOUT', 'Robot không xoay được tới góc yêu cầu.');
        this.#velocity = { vx: 0, vy: 0, wz: direction * TURN_RATE };
        yield;
        const { yaw } = this.#body.readTruth();
        remaining -= wrapAngle(yaw - previous);
        previous = yaw;
      }
      yield* this.#settle();
      const { yaw } = this.#body.readTruth();
      remaining -= wrapAngle(yaw - previous);
      previous = yaw;
    }
    this.#plan = { ...plan, yaw: wrapAngle(plan.yaw + angle) };
  }

  #turnToward(heading: number): number {
    const error = wrapAngle(heading - this.#body.readTruth().yaw);
    return Math.abs(error) > HEADING_TOLERANCE ? Math.sign(error) * TURN_RATE : 0;
  }

  *#moveJoints(pose: Record<string, number>): Motion {
    if (!this.#scene.suspended) throw new RobotError('NOT_ALLOWED', 'Chỉ xoay từng khớp được khi robot treo trên dây, nếu không robot sẽ ngã.');
    if (this.#machine.mode === 'idle') throw new RobotError('NOT_STARTED', 'Robot chưa khởi động. Hãy đặt lệnh "Khởi động" (start) lên đầu.');
    const { joints, defaultPose } = this.#policy.config;
    const from = this.#jointTarget ?? new Float64Array(defaultPose.length);
    const to = Float64Array.from(joints, (joint, i) => pose[studentJointName(joint)] ?? from[i]!);
    const ticks = Math.max(1, ticksFor(Math.max(...to.map((target, i) => Math.abs(target - from[i]!))) / JOINT_SPEED));
    for (let i = 1; i <= ticks; i++) {
      this.#jointTarget = from.map((start, j) => start + ((to[j]! - start) * i) / ticks);
      yield;
    }
    yield* waitFor(0.3);
  }

  #readGoal(): GoalReading {
    const { goal } = this.#scene;
    if (!goal) throw new RobotError('UNKNOWN_OBJECT', 'Bài này không có đích.');
    const { x, y, yaw } = this.#body.readTruth();
    return { x: goal.x, y: goal.y, distance: Math.hypot(goal.x - x, goal.y - y), bearing: wrapAngle(Math.atan2(goal.y - y, goal.x - x) - yaw) };
  }
}
