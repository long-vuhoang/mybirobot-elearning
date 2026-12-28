/** Trượt patin: bẻ lái qua năm cổng rồi về đích. Trượt cổng nào thì cộng thêm giây. */
import { skateCommand } from 'game-sim';
import { type Call, clip, isDown, type Live, type Match, type Move, type Player, putDown, STEP } from './match.ts';

/** Chỗ của từng cổng: cách vạch xuất phát, lệch trái phải, mét. Cách nhau 1,8 m vì để 1,2 m thì phản xạ trễ một phần tư giây chỉ qua được một hai cổng. */
export const GATES = [[1.8, 0.35], [3.6, -0.35], [5.4, 0.3], [7.2, -0.35], [9, 0.35]] as const;
export const GATE_HALF = 0.32, SKATE_METERS = 10.2, MISS_SECONDS = 2;
/** Ba mức tốc độ, m/s. Mức cuối mà rẽ gấp thì ngã. */
export const PACES = { calm: 0.6, fast: 0.8, daring: 1.05 } as const;
export type Pace = keyof typeof PACES;
const TURN = 1.65, MOST_HEADING = 0.95, MOST_AHEAD = 0.5;

export class Skate implements Match {
  readonly player: Player;
  live: Live = { time: 0, value: 0, speed: 0 };
  pace: Pace = 'calm';
  #turn = 0; #heading = 0; #gate = 0; #misses = 0; #over = false;
  constructor(player: Player) { this.player = player; this.reset(); }
  reset(): void { putDown(this.player, 'skates'); this.live = { time: 0, value: 0, speed: 0 }; this.#turn = 0; this.#heading = 0; this.#gate = 0; this.#misses = 0; this.#over = false; }
  move(move: Move): void { if (move.act === 'steer') this.#turn = move.turn; }
  async tick(): Promise<Call[]> {
    const { player } = this, { world } = player;
    // Hướng muốn đi không được bỏ xa hướng thật, nếu không thả tay ra rồi robot vẫn còn rẽ rất lâu.
    if (!this.#over) this.#heading = clip(clip(this.#heading + this.#turn * TURN * STEP, world.yaw - MOST_AHEAD, world.yaw + MOST_AHEAD), -MOST_HEADING, MOST_HEADING);
    await player.step(skateCommand(world, this.#over ? 0 : PACES[this.pace], this.#heading));
    if (this.#over) return [];
    const time = this.live.time + STEP, [x, y] = world.position, gate = GATES[this.#gate], calls: Call[] = [];
    this.live = { time, value: time + this.#misses * MISS_SECONDS, speed: 0 };
    if (gate && x >= gate[0]) { const hit = Math.abs(y - gate[1]) < GATE_HALF; if (!hit) this.#misses++; calls.push({ call: 'gate', nth: this.#gate++, hit }); }
    if (isDown(player)) { this.#over = true; calls.push({ call: 'done', value: null, why: 'fell' }); }
    else if (x >= SKATE_METERS) { this.#over = true; calls.push({ call: 'done', value: time + this.#misses * MISS_SECONDS, why: 'finish' }); }
    return calls;
  }
}
