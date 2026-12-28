/** Thi chạy: giữ nút thì tăng tốc, thả ra thì chậm lại. Robot tự lệch đường nên phải bẻ lái. */
import { type Call, clip, isDown, type Live, type Match, type Move, type Player, putDown, STEP } from './match.ts';

export const RACE_METERS = 8;
/** Nửa bề rộng đường chạy, mét. */
export const ROAD_HALF = 0.95;
/** Thang tốc độ. Đo với policy đi bộ, mỗi mức mười lượt: 1,6 m/s hiếm khi ngã, 1,9 ngã một nửa, 2,6 lần nào cũng ngã. */
export const TOP_SPEED = 2.6;
const PICK_UP = 0.45, SLOW_DOWN = 0.9, TURN = 0.6;

export class Race implements Match {
  readonly player: Player;
  live: Live = { time: 0, value: 0, speed: 0 };
  #gas = false; #turn = 0; #speed = 0; #over = false;
  constructor(player: Player) { this.player = player; this.reset(); }
  reset(): void { putDown(this.player, 'feet'); this.live = { time: 0, value: 0, speed: 0 }; this.#gas = false; this.#turn = 0; this.#speed = 0; this.#over = false; }
  move(move: Move): void { if (move.act === 'gas') this.#gas = move.on; if (move.act === 'steer') this.#turn = move.turn; }
  async tick(): Promise<Call[]> {
    const { player } = this, { world } = player;
    this.#speed = clip(this.#speed + (this.#gas && !this.#over ? PICK_UP : -SLOW_DOWN) * STEP, 0, TOP_SPEED);
    await player.step([this.#speed, 0, this.#over ? 0 : this.#turn * TURN]);
    if (this.#over) return [];
    const time = this.live.time + STEP, [x, y] = world.position, end = (value: number | null, why: 'finish' | 'fell' | 'out'): Call[] => { this.#over = true; return [{ call: 'done', value, why }]; };
    this.live = { time, value: time, speed: this.#speed / TOP_SPEED };
    if (isDown(player)) return end(null, 'fell');
    if (Math.abs(y) > ROAD_HALF) return end(null, 'out');
    return x >= RACE_METERS ? end(time, 'finish') : [];
  }
}
