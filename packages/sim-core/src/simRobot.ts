import type { MainModule, MjData, MjModel } from '@mujoco/mujoco';
import type { Command, CommandResult, RobotState } from 'mybirobot-sdk';

/** Một nhịp mô phỏng (s). Mọi lệnh kéo dài một số nguyên lần nhịp này. */
export const TICK_SECONDS = 0.02;

/** Lệnh có thời lượng: mỗi `yield` là một nhịp mô phỏng. */
export type Motion = Generator<void, Partial<CommandResult> | void, void>;

export interface SimRobot {
  readonly model: MjModel;
  readonly data: MjData;
  reset(seed: number): void;
  /** Tiến đúng một nhịp TICK_SECONDS. */
  tick(): Promise<void>;
  /** Lệnh có thời lượng trả về Motion, lệnh đọc trả về giá trị. */
  execute(command: Command): Motion | object;
  state(): RobotState;
  commandedVelocity(): { vx: number; wz: number };
  dispose(): void;
}

export function idOf(mujoco: MainModule, model: MjModel, kind: 'body' | 'joint' | 'actuator' | 'site', name: string): number {
  const type = { body: mujoco.mjtObj.mjOBJ_BODY, joint: mujoco.mjtObj.mjOBJ_JOINT, actuator: mujoco.mjtObj.mjOBJ_ACTUATOR, site: mujoco.mjtObj.mjOBJ_SITE }[kind];
  const id = mujoco.mj_name2id(model, type.value, name);
  if (id < 0) throw new Error(`Mô hình thiếu ${kind} "${name}".`);
  return id;
}

export const ticksFor = (seconds: number): number => Math.round(seconds / TICK_SECONDS);

export function* waitFor(seconds: number): Motion {
  for (let i = ticksFor(seconds); i > 0; i--) yield;
}
