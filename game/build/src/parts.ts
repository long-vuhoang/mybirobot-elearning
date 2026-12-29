/** Các khối của MyBipedal và số liệu của chúng. Hàm thuần, không vẽ gì.
 *  Động cơ nào ở khớp nào: src/module/joint_driver_module/cfg/joint_control.yaml của Mybipedal-deploy. Sơ đồ mạch: doc/Joint_driver_module/hardware.jpg cùng kho.
 *  Chỗ gắn động cơ: lưới và xml của mybipedal_rl_lab, đo bằng game/build/tools/motors.py. Cẳng chân mang cả động cơ gối lẫn cổ chân.
 *  Lực, cân nặng, điện áp của động cơ: https://openelab.io/blogs/learn/robstride-joint-torque-thermal-sizing-can-setup. IMU: sách hướng dẫn DM-IMU-L1 V1.2 của hãng. */

export type Side = 'left' | 'right';
/** Từ hông xuống bàn chân. Khối sau bám vào khối trước, nên phải lắp theo thứ tự này. */
export const LINKS = ['hip_pitch', 'hip_roll', 'hip_yaw', 'knee', 'ankle'] as const;
export type Link = (typeof LINKS)[number];
export interface Motor { name: string; /** Đường kính và bề dày, mm. */ size: readonly [number, number]; /** Mô-men lớn nhất, N·m. */ torque: number; /** g */ weight: number; /** Điện áp chạy được, V. */ volts: readonly [number, number]; /** Số động cơ loại này trên cả robot. */ count: number }
export const MOTORS = {
  rs02: { name: 'Robstride RS02', size: [79, 46], torque: 17, weight: 380, volts: [24, 60], count: 4 },
  rs05: { name: 'Robstride RS05', size: [46, 46], torque: 5.5, weight: 191, volts: [15, 60], count: 2 },
  rs00: { name: 'Robstride RS00', size: [57, 52], torque: 14, weight: 310, volts: [24, 60], count: 4 },
} as const satisfies Record<string, Motor>;
export type MotorKind = keyof typeof MOTORS;
export const MOTOR_OF: Record<Link, MotorKind> = { hip_pitch: 'rs02', hip_roll: 'rs02', hip_yaw: 'rs05', knee: 'rs00', ankle: 'rs00' };
/** Nhấc được bao nhiêu kg ở đầu một thanh dài 30 cm. Ví dụ để học sinh hình dung ra N·m. */
export const liftOf = ({ torque }: Motor): number => torque / (0.3 * 9.81);

/** Năm động cơ của chân trái. Hai cái cùng loại dùng thay nhau được. */
export const MOTOR_PIECES = ['rs02a', 'rs02b', 'rs05a', 'rs00a', 'rs00b'] as const;
export type MotorPiece = (typeof MOTOR_PIECES)[number];
export const kindOf = (piece: MotorPiece): MotorKind => piece.slice(0, 4) as MotorKind;
/** Mọi mảnh học sinh phải lắp. */
export const PIECES = [...MOTOR_PIECES, ...LINKS] as const;
export type Piece = (typeof PIECES)[number];
export const isMotor = (piece: Piece): piece is MotorPiece => (MOTOR_PIECES as readonly string[]).includes(piece);

/** Tâm và trục của động cơ ở từng khớp chân trái, trong hệ của thân robot khi chân duỗi thẳng, mm. Chân phải đối xứng qua mặt phẳng giữa.
 *  on: khối mang động cơ đó đi theo khi khớp gập. */
export const MOUNTS: Record<Link, { center: readonly [number, number, number]; axis: readonly [number, number, number]; on: Link | 'base' }> = {
  hip_pitch: { center: [-37.1, 36.7, 22.5], axis: [0, 1, 0], on: 'base' },
  hip_roll: { center: [-35.8, 111.5, 22.5], axis: [1, 0, 0], on: 'hip_pitch' },
  hip_yaw: { center: [-36.5, 111.5, -68], axis: [0, 0, 1], on: 'hip_yaw' },
  knee: { center: [-36.2, 112.2, -165.5], axis: [0, 1, 0], on: 'knee' },
  ankle: { center: [-36.2, 112.2, -319.5], axis: [0, 1, 0], on: 'knee' },
};

export const BOARDS = ['switch', 'buck', 'brain', 'imu', 'can', 'radio'] as const;
export type BoardId = (typeof BOARDS)[number];
export const VOLTS = [12, 36, 72] as const;
export type Volts = (typeof VOLTS)[number];
/** Mỗi loại pin một màu và một cỡ, để đổi pin là thấy ngay cục khác. size: so với khoang pin thật, dài theo chiều trước sau, rộng, cao. Pin 72 V dài quá nên thò ra sau lưng. */
export const PACKS: Record<Volts, { color: string; size: readonly [number, number, number] }> = { 12: { color: 'seagreen', size: [0.62, 0.8, 0.72] }, 36: { color: 'crimson', size: [1, 1, 1] }, 72: { color: 'darkorange', size: [1.55, 1, 1] } };
/** Dưới mức này động cơ không chạy, trên mức này thì cháy. Lấy khoảng mà cả ba loại động cơ cùng chịu được. */
export const SAFE_VOLTS = [Math.max(...Object.values(MOTORS).map(({ volts }) => volts[0])), Math.min(...Object.values(MOTORS).map(({ volts }) => volts[1]))] as const;
