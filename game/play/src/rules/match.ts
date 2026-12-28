/** Phần chung của mọi trò: một ván gồm robot trong mô phỏng, luật, và những gì trọng tài báo ra. Chạy trong Worker, không biết gì về giao diện. */
import { type Player, ROBOTS, STEP_SECONDS, type Triple } from 'game-sim';

export type GameId = 'race' | 'hop' | 'gap' | 'skate';
/** Việc người chơi làm. */
export type Move =
  /** Bẻ lái: 1 là trái, −1 là phải, 0 là thả tay. */
  | { act: 'steer'; turn: number }
  /** Giữ hay thả nút chạy. */
  | { act: 'gas'; on: boolean }
  /** Nhảy tại chỗ, lực từ 0 tới 1. */
  | { act: 'jump'; power: number }
  /** Chạy đà và nhảy qua khe. */
  | { act: 'leap' };
/** Trọng tài báo. value tính bằng giây hoặc cm, null là không có kết quả. */
export type Call =
  | { call: 'try'; value: number; fell: boolean }
  | { call: 'gate'; nth: number; hit: boolean }
  | { call: 'done'; value: number | null; why: 'finish' | 'fell' | 'out' };
/** Con số hiện trên màn lúc đang chơi. speed: 0 là đứng yên, 1 là hết thang. */
export interface Live { time: number; value: number; speed: number }

export interface Match {
  readonly player: Player;
  readonly live: Live;
  /** Đưa robot về chỗ xuất phát và xóa kết quả. */
  reset(): void;
  move(move: Move): void;
  /** Tiến 20 ms. Trọng tài gọi done rồi vẫn gọi tiếp được, để robot đứng lại cho đàng hoàng. */
  tick(): Promise<Call[]>;
}

export const { stand, outfits } = ROBOTS.biped;
export const STEP = STEP_SECONDS;
export const clip = (value: number, least: number, most: number): number => Math.max(least, Math.min(most, value));
/** Ngã: thân nghiêng quá, hoặc có phần ngoài bàn chân chạm đất. */
export const isDown = ({ world }: Player): boolean => world.upright < 0.6 || world.bodyDown();
/** Đặt robot đứng cách mặt đất một khoảng rất nhỏ, để bàn chân không lún vào sàn ngay từ đầu. */
export const putDown = (player: Player, outfit: keyof typeof outfits, xy: readonly [number, number] = [0, 0]): void => player.reset({ height: outfits[outfit].standHeight + 0.004, quat: [1, 0, 0, 0], joints: stand, xy });
export type { Player, Triple };
