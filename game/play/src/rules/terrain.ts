/** Vượt địa hình: đường càng về cuối càng gồ ghề. Đi được bao xa thì tính bấy nhiêu, ngã cũng tính. */
import { type Box, type Scene, seeded } from 'game-sim';
import { type Call, isDown, type Live, type Match, MOST_BACK, type Move, type Player, putDown, STEP, type Why } from './match.ts';
import { Throttle } from './throttle.ts';

export const TERRAIN_METERS = 12, TERRAIN_HALF = 0.9;
/** Đoạn phẳng lấy đà, và độ dài từng viên, mét. */
export const TERRAIN_FROM = 0.6;
const STONE = 0.2, MOST_SECONDS = 60;
/** Chỗ cách vạch xuất phát x mét thì viên cao nhất nhô lên bao nhiêu mét. Đo cả đoạn cùng một mức: 2 cm ít khi ngã, 4 cm ngã một nửa, 6 cm gần như luôn ngã. */
export const roughAt = (x: number): number => 0.01 + (0.055 * (x - TERRAIN_FROM)) / (TERRAIN_METERS - TERRAIN_FROM);
/** Lần nào cũng cùng một đường, để kết quả so được với nhau. */
export const STONES: readonly Box[] = (() => {
  const random = seeded(11), across = Math.round((2 * TERRAIN_HALF) / STONE), stones: Box[] = [];
  for (let x = TERRAIN_FROM + STONE / 2; x < TERRAIN_METERS + 0.6; x += STONE) for (let k = 0; k < across; k++) { const top = roughAt(x) * random(); stones.push({ center: [x, (k - (across - 1) / 2) * STONE, top / 2 - 0.05], half: [STONE / 2, STONE / 2, top / 2 + 0.05] }); }
  return stones;
})();
export const TERRAIN: Scene = { boxes: STONES };

export class Terrain implements Match {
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
    const time = this.live.time + STEP, [x, y] = player.world.position, value = Math.min(TERRAIN_METERS, Math.max(this.live.value, x)), end = (why: Why): Call[] => { this.#over = true; return [{ call: 'done', value: value >= 0.1 ? value : null, why }]; };
    this.live = { time, value, speed: this.#throttle.share };
    if (x >= TERRAIN_METERS) return end('finish');
    if (isDown(player)) return end('fell');
    if (Math.abs(y) > TERRAIN_HALF || x < -MOST_BACK) return end('out');
    return time >= MOST_SECONDS ? end('late') : [];
  }
}
