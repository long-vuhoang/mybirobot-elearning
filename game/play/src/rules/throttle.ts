/** Chân ga và tay lái, dùng chung cho các trò chạy bằng policy đi bộ: giữ nút thì tăng tốc, thả ra thì chậm lại. */
import { clip, type Move, STEP } from './match.ts';

/** Thang tốc độ. Đo với policy đi bộ trên đường phẳng, mỗi mức mười lượt: 1,6 m/s hiếm khi ngã, 1,9 ngã một nửa, 2,6 lần nào cũng ngã. */
export const TOP_SPEED = 2.6;
const PICK_UP = 0.45, SLOW_DOWN = 0.9, TURN = 0.6;

export class Throttle {
  #gas = false; #turn = 0; #speed = 0;
  move(move: Move): void { if (move.act === 'gas') this.#gas = move.on; if (move.act === 'steer') this.#turn = move.turn; }
  /** 0 là đứng yên, 1 là hết thang. */
  get share(): number { return this.#speed / TOP_SPEED; }
  /** Lệnh cho policy đi bộ ở 20 ms tới. over: hết ván, robot tự chậm lại. */
  command(over: boolean): [number, number, number] { this.#speed = clip(this.#speed + (this.#gas && !over ? PICK_UP : -SLOW_DOWN) * STEP, 0, TOP_SPEED); return [this.#speed, 0, over ? 0 : this.#turn * TURN]; }
}
