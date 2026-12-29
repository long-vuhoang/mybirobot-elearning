/** Các khối của MyBipedal và số liệu của chúng. Hàm thuần, không vẽ gì.
 *  Động cơ nào ở khớp nào: src/module/joint_driver_module/cfg/joint_control.yaml của Mybipedal-deploy. Sơ đồ mạch: doc/Joint_driver_module/hardware.jpg cùng kho.
 *  Lực, cân nặng, điện áp của động cơ: https://openelab.io/blogs/learn/robstride-joint-torque-thermal-sizing-can-setup. IMU: sách hướng dẫn DM-IMU-L1 V1.2 của hãng. */

export type Side = 'left' | 'right';
/** Từ hông xuống bàn chân. Khối sau bám vào khối trước, nên phải lắp theo thứ tự này. */
export const LINKS = ['hip_pitch', 'hip_roll', 'hip_yaw', 'knee', 'ankle'] as const;
export type Link = (typeof LINKS)[number];
export interface Motor { name: string; /** Mô-men lớn nhất, N·m. */ torque: number; /** g */ weight: number; /** Điện áp chạy được, V. */ volts: readonly [number, number]; /** Số động cơ loại này trên cả robot. */ count: number }
export const MOTORS = {
  rs02: { name: 'Robstride RS02', torque: 17, weight: 380, volts: [24, 60], count: 4 },
  rs05: { name: 'Robstride RS05', torque: 5.5, weight: 191, volts: [15, 60], count: 2 },
  rs00: { name: 'Robstride RS00', torque: 14, weight: 310, volts: [24, 60], count: 4 },
} as const satisfies Record<string, Motor>;
export const MOTOR_OF: Record<Link, keyof typeof MOTORS> = { hip_pitch: 'rs02', hip_roll: 'rs02', hip_yaw: 'rs05', knee: 'rs00', ankle: 'rs00' };
/** Nhấc được bao nhiêu kg ở đầu một thanh dài 30 cm. Ví dụ để học sinh hình dung ra N·m. */
export const liftOf = ({ torque }: Motor): number => torque / (0.3 * 9.81);

/** Tên lưới trong mô hình 3D thuộc khối này. Động cơ hông đi liền với vỏ của nó. */
export const belongs = (mesh: string, side: Side, link: Link): boolean => mesh === `${side}_${link}` || (link === 'hip_pitch' && mesh === `${side}_motor`);

export const BOARDS = ['switch', 'buck', 'brain', 'imu', 'can', 'radio'] as const;
export type BoardId = (typeof BOARDS)[number];
export const VOLTS = [12, 36, 72] as const;
export type Volts = (typeof VOLTS)[number];
/** Mỗi loại pin một màu và một cỡ, để đổi pin là thấy ngay cục khác. size: so với khoang pin thật, dài theo chiều trước sau, rộng, cao. Pin 72 V dài quá nên thò ra sau lưng. */
export const PACKS: Record<Volts, { color: string; size: readonly [number, number, number] }> = { 12: { color: 'seagreen', size: [0.62, 0.8, 0.72] }, 36: { color: 'crimson', size: [1, 1, 1] }, 72: { color: 'darkorange', size: [1.55, 1, 1] } };
/** Dưới mức này động cơ không chạy, trên mức này thì cháy. Lấy khoảng mà cả ba loại động cơ cùng chịu được. */
export const SAFE_VOLTS = [Math.max(...Object.values(MOTORS).map(({ volts }) => volts[0])), Math.min(...Object.values(MOTORS).map(({ volts }) => volts[1]))] as const;
