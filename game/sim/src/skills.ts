/** Các kỹ năng, mỗi kỹ năng một policy. Thêm policy thì thêm một mục ở đây và tệp ONNX trong assets/policies. */
import type { RobotId } from './robots.ts';

interface Shared {
  robot: RobotId;
  outfit: string;
  /** Số khung hình gần nhất mà policy đọc. */
  history: number;
  /** Số con số trong lệnh, đứng cuối đầu vào. */
  command: number;
  /** Góc đặt = tư thế đứng + hệ số này × đầu ra của policy. */
  actionScale: number;
}
/** Policy của mybipedal_rl_lab3: một mạng, đọc thẳng các khung hình. policies: tên tệp trong assets/policies. */
export interface PlainSkill extends Shared { brain: 'plain'; policies: readonly [string] }
/** Policy đi bộ của Mybipedal-deploy: mạng thứ nhất đoán vận tốc từ quá khứ, mạng thứ hai chọn góc khớp theo nhịp chân. */
export interface GaitSkill extends Shared { brain: 'gait'; policies: readonly [encoder: string, actor: string]; gait: { /** Số bước đôi mỗi giây. */ frequency: number; offset: number; duration: number; swingHeight: number } }
export type Skill = PlainSkill | GaitSkill;

const LAB3 = { robot: 'biped', brain: 'plain', history: 10, command: 4, actionScale: 0.5 } as const;

export const SKILLS = {
  walk: { robot: 'biped', brain: 'gait', outfit: 'feet', policies: ['walk_encoder.onnx', 'walk_actor.onnx'], history: 10, command: 3, actionScale: 0.25, gait: { frequency: 0.8, offset: 0.5, duration: 0.5, swingHeight: 0.12 } },
  hop: { ...LAB3, outfit: 'feet', policies: ['hop.onnx'] },
  gapJump: { ...LAB3, outfit: 'feet', policies: ['gap_jump.onnx'] },
  skate: { ...LAB3, outfit: 'skates', policies: ['skate.onnx'] },
} satisfies Record<string, Skill>;
export type SkillId = keyof typeof SKILLS;
