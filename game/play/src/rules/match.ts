/** Phần chung của mọi trò: một ván gồm robot trong mô phỏng, luật, và những gì trọng tài báo ra. Chạy trong Worker, không biết gì về giao diện. */
import { type Player, ROBOTS, STEP_SECONDS, type Triple } from 'game-sim';

export type GameId = 'race' | 'hop' | 'gap' | 'skate' | 'slope' | 'terrain' | 'ball';
/** Trò mà trước mỗi lượt người chơi tự chọn độ khó. */
export type TunedId = 'gap' | 'slope';
/** Việc người chơi làm. */
export type Move =
  /** Bẻ lái: 1 là trái, −1 là phải, 0 là thả tay. */
  | { act: 'steer'; turn: number }
  /** Giữ hay thả nút chạy. */
  | { act: 'gas'; on: boolean }
  /** Gạt cần, từ −1 tới 1. ahead: tiến hay lùi. side: đi ngang, 1 là sang trái. */
  | { act: 'walk'; ahead: number; side: number }
  /** Nhảy tại chỗ, lực từ 0 tới 1. */
  | { act: 'jump'; power: number }
  /** Bắt đầu một lượt với độ khó đang chọn. */
  | { act: 'leap' };
/** Vì sao hết ván: xong việc, ngã, ra ngoài sân, hết giờ, hay bóng ra ngoài. */
export type Why = 'finish' | 'fell' | 'out' | 'late' | 'missed';
/** Trọng tài báo. value tính bằng đơn vị của trò, null là không có kết quả. */
export type Call =
  | { call: 'try'; value: number; fell: boolean }
  | { call: 'gate'; nth: number; hit: boolean }
  /** Hai chân vừa chạm đất sau khi bay. */
  | { call: 'land' }
  | { call: 'done'; value: number | null; why: Why };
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

/** Đổi độ khó là phải dựng cảnh khác, nên luật nhận một robot mới đứng trong cảnh đó và trả lại robot cũ để dọn. */
export interface Tuned extends Match { readonly setting: number; swap(player: Player, setting: number): Player }
/** Khoảng chọn. Tới safe thì gần như chắc được, quá risky thì hiếm khi được. */
export interface Range { least: number; most: number; first: number; safe: number; risky: number }
export const TRIES = 3;
/** Lùi quá vạch xuất phát chừng này mét thì coi như ra ngoài đường. */
export const MOST_BACK = 1.5;

export const { stand, outfits } = ROBOTS.biped;
export const STEP = STEP_SECONDS;
export const clip = (value: number, least: number, most: number): number => Math.max(least, Math.min(most, value));
/** Ngã: thân nghiêng quá, hoặc có phần ngoài bàn chân chạm đất. */
export const isDown = ({ world }: Player): boolean => world.upright < 0.6 || world.bodyDown();
/** Đặt robot đứng cách mặt đất một khoảng rất nhỏ, để bàn chân không lún vào sàn ngay từ đầu. */
export const putDown = (player: Player, outfit: keyof typeof outfits, xy: readonly [number, number] = [0, 0]): void => player.reset({ height: outfits[outfit].standHeight + 0.004, quat: [1, 0, 0, 0], joints: stand, xy });
/** Biết lúc nào robot vừa tiếp đất: cả hai chân đã rời đất đủ lâu, rồi một chân chạm lại. Bước đi bình thường thì hai chân không rời đất lâu tới vậy. */
export class Landing {
  #up = 0;
  touched({ world: { footForce: [left, right] } }: Player): boolean { if (left < 1 && right < 1) { this.#up += STEP; return false; } const landed = this.#up >= 0.12; this.#up = 0; return landed; }
}
export type { Player, Triple };
