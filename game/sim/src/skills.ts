/** Các kỹ năng, mỗi kỹ năng một policy. Thêm policy thì thêm một mục ở đây và một tệp ONNX trong assets/policies. */
import type { RobotId } from './robots.ts';

export interface Skill {
  robot: RobotId;
  outfit: string;
  /** Tên tệp trong assets/policies. */
  policy: string;
  /** Số khung hình gần nhất mà policy đọc. */
  history: number;
  /** Số con số trong lệnh, đứng cuối đầu vào. */
  command: number;
  /** Góc đặt = tư thế đứng + hệ số này × đầu ra của policy. */
  actionScale: number;
}
/** Policy của mybipedal_rl_lab3 có chung đầu vào và đầu ra. */
const LAB3 = { robot: 'biped', history: 10, command: 4, actionScale: 0.5 } as const;

export const SKILLS = {
  hop: { ...LAB3, outfit: 'feet', policy: 'hop.onnx' },
  gapJump: { ...LAB3, outfit: 'feet', policy: 'gap_jump.onnx' },
  skate: { ...LAB3, outfit: 'skates', policy: 'skate.onnx' },
} satisfies Record<string, Skill>;
export type SkillId = keyof typeof SKILLS;
