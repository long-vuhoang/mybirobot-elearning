import type { RobotKind } from './types.ts';

export interface NumberParam {
  kind: 'number';
  unit: 'm' | 'rad' | 's' | 'm/s' | 'rad/s';
  min: number;
  max: number;
  outOfRange: 'clamp' | 'reject';
  default?: number;
}
export interface ChoiceParam { kind: 'choice'; options: readonly string[]; default?: string }
export interface TextParam { kind: 'text' }
export interface PoseParam { kind: 'pose' }
/** Góc của khớp nêu trong tham số `joint`. Giới hạn lấy từ JOINT_LIMITS, vượt thì kẹp lại và cảnh báo. */
export interface JointAngleParam { kind: 'jointAngle' }
export type Param = NumberParam | ChoiceParam | TextParam | PoseParam | JointAngleParam;

export interface CommandSpec {
  robots: readonly RobotKind[];
  /** Lệnh có thời lượng làm đồng hồ mô phỏng chạy. Lệnh đọc trả lời ngay. */
  takesTime: boolean;
  summary: string;
  params: Record<string, Param>;
}

export const ARM_OPTIONS = ['left', 'right', 'both'] as const;
const arm: ChoiceParam = { kind: 'choice', options: ARM_OPTIONS };
const onTable = (min: number, max: number): NumberParam => ({ kind: 'number', unit: 'm', min, max, outOfRange: 'reject' });
const shift = (): NumberParam => ({ kind: 'number', unit: 'm', min: -0.5, max: 0.5, outOfRange: 'reject', default: 0 });
const speed = (unit: 'm/s' | 'rad/s', limit: number): NumberParam => ({ kind: 'number', unit, min: -limit, max: limit, outOfRange: 'clamp', default: 0 });
const command = <T extends CommandSpec>(spec: T): T => spec;

/**
 * Nguồn sự thật duy nhất về lệnh robot. Bộ kiểm tra, API cho học sinh, khối Blockly
 * và docs/lesson-map.md đều đọc từ đây.
 */
export const COMMANDS = {
  start: command({ robots: ['biped', 'arms'], takesTime: true, summary: 'Khởi động robot, đưa về tư thế sẵn sàng', params: {} }),
  wait: command({ robots: ['biped', 'arms'], takesTime: true, summary: 'Chờ', params: { seconds: { kind: 'number', unit: 's', min: 0, max: 60, outOfRange: 'reject' } } }),

  moveBy: command({ robots: ['biped'], takesTime: true, summary: 'Đi tới hoặc lùi một quãng, tự sửa sai số', params: { distance: { kind: 'number', unit: 'm', min: -5, max: 5, outOfRange: 'reject' } } }),
  turnBy: command({ robots: ['biped'], takesTime: true, summary: 'Xoay một góc, tự sửa sai số. Dương là xoay trái', params: { angle: { kind: 'number', unit: 'rad', min: -2 * Math.PI, max: 2 * Math.PI, outOfRange: 'reject' } } }),
  setVelocity: command({ robots: ['biped'], takesTime: false, summary: 'Đặt vận tốc, robot giữ tới khi có lệnh khác', params: { vx: speed('m/s', 0.5), wz: speed('rad/s', 0.5), vy: speed('m/s', 0.3) } }),
  stop: command({ robots: ['biped'], takesTime: true, summary: 'Dừng di chuyển', params: {} }),
  getGoal: command({ robots: ['biped'], takesTime: false, summary: 'Khoảng cách và hướng tới đích', params: {} }),

  moveGripper: command({ robots: ['arms'], takesTime: true, summary: 'Đưa tay kẹp tới tọa độ trên bàn', params: { arm, x: onTable(0.1, 0.6), y: onTable(-0.5, 0.5), z: onTable(0, 0.5) } }),
  moveGripperTo: command({ robots: ['arms'], takesTime: true, summary: 'Đưa tay kẹp tới một vật', params: { arm, object: { kind: 'text' }, above: { kind: 'number', unit: 'm', min: 0, max: 0.3, outOfRange: 'reject', default: 0 } } }),
  moveGripperBy: command({ robots: ['arms'], takesTime: true, summary: 'Dời tay kẹp so với chỗ đang đứng', params: { arm, dx: shift(), dy: shift(), dz: shift() } }),
  closeGripper: command({ robots: ['arms'], takesTime: true, summary: 'Kẹp lại', params: { arm } }),
  openGripper: command({ robots: ['arms'], takesTime: true, summary: 'Mở kẹp', params: { arm } }),
  wave: command({ robots: ['arms'], takesTime: true, summary: 'Vẫy tay chào', params: { arm } }),
  home: command({ robots: ['arms'], takesTime: true, summary: 'Đưa hai tay về tư thế sẵn sàng', params: {} }),
  getObject: command({ robots: ['arms'], takesTime: false, summary: 'Tọa độ của một vật trên bàn', params: { name: { kind: 'text' } } }),

  setJoint: command({ robots: ['biped', 'arms'], takesTime: true, summary: 'Xoay một khớp tới góc cho trước', params: { joint: { kind: 'text' }, angle: { kind: 'jointAngle' } } }),
  setPose: command({ robots: ['biped', 'arms'], takesTime: true, summary: 'Xoay nhiều khớp cùng lúc', params: { pose: { kind: 'pose' } } }),
  getState: command({ robots: ['biped', 'arms'], takesTime: false, summary: 'Đọc trạng thái robot', params: {} }),
} as const;

export type CommandName = keyof typeof COMMANDS;
export type CommandArgs = Record<string, number | string | Record<string, number>>;
export interface Command { name: CommandName; args: CommandArgs }

/** Giới hạn góc (rad) theo tên khớp dành cho học sinh. */
export const JOINT_LIMITS: Record<RobotKind, Record<string, readonly [number, number]>> = {
  biped: {
    left_hip_pitch: [-3.14, 2.61], left_hip_roll: [-3.1, 0.3], left_hip_yaw: [-3, 3], left_knee: [-1.57, 0.25], left_ankle: [-1.6, 1.46],
    right_hip_pitch: [-3.14, 2.61], right_hip_roll: [-0.3, 3.1], right_hip_yaw: [-3, 3], right_knee: [-1.57, 0.25], right_ankle: [-1.6, 1.46],
  },
  arms: {
    left_shoulder_pitch: [-3.14, 2.61], left_shoulder_roll: [-3.1, 0.3], left_shoulder_yaw: [-3, 3], left_elbow: [-2.3, 0.25],
    left_wrist_pitch: [-1.77, 1.46], left_wrist_roll: [-1.66, 1.66], left_wrist_yaw: [-1.66, 1.66],
    right_shoulder_pitch: [-3.14, 2.61], right_shoulder_roll: [-0.3, 3.1], right_shoulder_yaw: [-3, 3], right_elbow: [-2.3, 0.25],
    right_wrist_pitch: [-1.77, 1.46], right_wrist_roll: [-1.66, 1.66], right_wrist_yaw: [-1.66, 1.66],
  },
};
