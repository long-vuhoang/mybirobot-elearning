/** Thi chạy: về đích nhanh nhất. Robot tự lệch đường nên phải bẻ lái. */
import { type Call, isDown, type Live, type Match, MOST_BACK, type Move, type Player, putDown, STEP, type Why } from './match.ts';
import { Throttle } from './throttle.ts';

export const RACE_METERS = 8;
/** Nửa bề rộng đường chạy, mét. */
export const ROAD_HALF = 0.95;

export class Race implements Match {
  readonly player: Player;
  live: Live = { time: 0, value: 0, speed: 0 };
  #throttle = new Throttle(); #over = false;
  constructor(player: Player) { this.player = player; this.reset(); }
  reset(): void { putDown(this.player, 'feet'); this.live = { time: 0, value: 0, speed: 0 }; this.#throttle = new Throttle(); this.#over = false; }
  move(move: Move): void { this.#throttle.move(move); }
  async tick(): Promise<Call[]> {
    const { player } = this;
    await player.step(this.#throttle.command(this.#over));
    if (this.#over) return [];
    const time = this.live.time + STEP, [x, y] = player.world.position, end = (value: number | null, why: Why): Call[] => { this.#over = true; return [{ call: 'done', value, why }]; };
    this.live = { time, value: time, speed: this.#throttle.share };
    if (isDown(player)) return end(null, 'fell');
    if (Math.abs(y) > ROAD_HALF || x < -MOST_BACK) return end(null, 'out');
    return x >= RACE_METERS ? end(time, 'finish') : [];
  }
}
