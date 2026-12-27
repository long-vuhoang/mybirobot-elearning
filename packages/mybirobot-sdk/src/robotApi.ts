import type { CommandName } from './commands.ts';
import type { ArmChoice, CommandResult, GoalReading, Point, RobotState } from './types.ts';

/** Kênh gửi lệnh. Khối lệnh, code tay và kiểm thử đều dùng chung lớp `RobotApi` trên kênh này. */
export type SendCommand = (name: CommandName, args: Record<string, unknown>) => Promise<unknown>;

/** Toàn bộ những gì học sinh gọi được. */
export interface RobotApi {
  start(): Promise<CommandResult>;
  wait(seconds: number): Promise<CommandResult>;
  getState(): Promise<RobotState>;

  moveBy(distance: number): Promise<CommandResult>;
  turnBy(angle: number): Promise<CommandResult>;
  setVelocity(vx: number, wz?: number, vy?: number): Promise<CommandResult>;
  stop(): Promise<CommandResult>;
  getGoal(): Promise<GoalReading>;

  moveGripper(arm: ArmChoice, x: number, y: number, z: number): Promise<CommandResult>;
  moveGripperTo(arm: ArmChoice, object: string, above?: number): Promise<CommandResult>;
  moveGripperBy(arm: ArmChoice, dx: number, dy: number, dz: number): Promise<CommandResult>;
  closeGripper(arm: ArmChoice): Promise<CommandResult>;
  openGripper(arm: ArmChoice): Promise<CommandResult>;
  wave(arm: ArmChoice): Promise<CommandResult>;
  home(): Promise<CommandResult>;
  getObject(name: string): Promise<Point>;

  setJoint(joint: string, angle: number): Promise<CommandResult>;
  setPose(pose: Record<string, number>): Promise<CommandResult>;
}

export function createRobotApi(send: SendCommand): RobotApi {
  const run = (name: CommandName, args: Record<string, unknown> = {}): Promise<CommandResult> => send(name, args) as Promise<CommandResult>;
  return {
    start: () => run('start'),
    wait: (seconds) => run('wait', { seconds }),
    getState: () => send('getState', {}) as Promise<RobotState>,
    moveBy: (distance) => run('moveBy', { distance }),
    turnBy: (angle) => run('turnBy', { angle }),
    setVelocity: (vx, wz, vy) => run('setVelocity', { vx, wz, vy }),
    stop: () => run('stop'),
    getGoal: () => send('getGoal', {}) as Promise<GoalReading>,
    moveGripper: (arm, x, y, z) => run('moveGripper', { arm, x, y, z }),
    moveGripperTo: (arm, object, above) => run('moveGripperTo', { arm, object, above }),
    moveGripperBy: (arm, dx, dy, dz) => run('moveGripperBy', { arm, dx, dy, dz }),
    closeGripper: (arm) => run('closeGripper', { arm }),
    openGripper: (arm) => run('openGripper', { arm }),
    wave: (arm) => run('wave', { arm }),
    home: () => run('home'),
    getObject: (name) => send('getObject', { name }) as Promise<Point>,
    setJoint: (joint, angle) => run('setJoint', { joint, angle }),
    setPose: (pose) => run('setPose', { pose }),
  };
}
