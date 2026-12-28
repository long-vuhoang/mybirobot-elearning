/** Các robot trong Playground. Thêm robot thì thêm một mục ở đây và một mô hình trong assets/robots. Số liệu của MyBipedal chép từ assets/constants.py của mybipedal_rl_lab3. */
export type Triple = readonly [number, number, number];

/** Robot mang gì ở chân. Mỗi kiểu là một mô hình riêng, vì khối lượng và chỗ chạm đất khác nhau. */
export interface Outfit {
  /** Tên tệp trong assets/robots. */
  model: string;
  /** Độ cao của thân khi đứng yên, mét. */
  standHeight: number;
  /** Các điểm thấp nhất của bàn chân trái, trong hệ của cổ chân. Chân phải thì đổi dấu y. */
  soles: readonly Triple[];
  /** Từ điểm trên xuống mặt đất: bán kính bánh xe. Bàn chân thường thì bằng 0. */
  drop: number;
}
export interface RobotSpec {
  base: string;
  /** Thân của hai bàn chân, trái trước. */
  feet: readonly [string, string];
  /** Phần đầu tên của những thân được phép chạm đất, theo từng chân. */
  footParts: readonly RegExp[];
  /** Thứ tự này là thứ tự của policy. */
  joints: readonly string[];
  /** Tư thế đứng, cũng là gốc của góc khớp mà policy đọc và trả ra. */
  stand: readonly number[];
  kp: readonly number[];
  kd: readonly number[];
  /** Mô-men lớn nhất, N·m. */
  effort: readonly number[];
  outfits: Record<string, Outfit>;
}

const LEG = ['hip_pitch', 'hip_roll', 'hip_yaw', 'knee', 'ankle_pitch'];
const both = (leg: readonly number[]): number[] => [...leg, ...leg];
const [SOLE_X, SOLE_Y, HALF_LENGTH, HALF_WIDTH, SOLE_Z] = [0.0159, -0.026, 0.0737, 0.027, -0.047], WHEEL_Z = SOLE_Z - 0.012;

export const ROBOTS = {
  biped: {
    base: 'base_link',
    feet: ['left_ankle_pitch_link', 'right_ankle_pitch_link'],
    footParts: [/^left_.*(ankle|wheel)/, /^right_.*(ankle|wheel)/],
    joints: ['left', 'right'].flatMap((side) => LEG.map((joint) => `${side}_${joint}_joint`)),
    stand: both([-0.2, 0, 0, -0.5, -0.3]),
    kp: both([80, 80, 30, 80, 50]),
    kd: both([2.3, 2.3, 1.5, 2.3, 1.8]),
    effort: both([17, 17, 6, 14, 14]),
    outfits: {
      feet: { model: 'biped.xml', standHeight: 0.3546, soles: [-1, 1].flatMap((a) => [-1, 1].map((b): Triple => [SOLE_X + a * HALF_LENGTH, SOLE_Y + b * HALF_WIDTH, SOLE_Z])), drop: 0 },
      skates: { model: 'biped-skates.xml', standHeight: 0.3966, soles: [[0.081, SOLE_Y, WHEEL_Z], [-0.049, SOLE_Y, WHEEL_Z]], drop: 0.03 },
    },
  },
} satisfies Record<string, RobotSpec>;
export type RobotId = keyof typeof ROBOTS;
