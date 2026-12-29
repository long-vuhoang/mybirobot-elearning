/** Leo dốc: chọn dốc bao nhiêu độ, giữ nút lấy đà rồi leo. Ba lượt, lấy dốc cao nhất lên được. Robot tự giữ thẳng hướng. */
import type { Scene } from 'game-sim';
import { type Call, clip, isDown, type Live, type Move, type Player, putDown, type Range, STEP, TRIES, type Tuned } from './match.ts';
import { Throttle } from './throttle.ts';

/** Độ dốc, tính bằng độ. Đo với bảy cách giữ ga, mỗi cách ba lượt: 10° gần như lượt nào cũng lên, 13° chỉ lên khi giữ quanh 1,3 m/s, từ 16° không lượt nào lên. */
export const SLOPE: Range = { least: 4, most: 18, first: 8, safe: 10, risky: 13 };
/** Chân dốc cách vạch xuất phát bao xa, và mặt dốc dài bao nhiêu, mét. */
export const RAMP_FROM = 1.2, RAMP_LONG = 2.6, RAMP_HALF = 0.8;
const THICK = 0.1, SUMMIT = 1.6, MOST_SECONDS = 15, REST_SECONDS = 1, FALLEN_SECONDS = 1.2;
const radians = (degrees: number): number => (degrees * Math.PI) / 180;
/** Đỉnh dốc ở đâu. */
export const topOf = (degrees: number): { x: number; z: number } => ({ x: RAMP_FROM + RAMP_LONG * Math.cos(radians(degrees)), z: RAMP_LONG * Math.sin(radians(degrees)) });
export function slopeOf(degrees: number): Scene {
  const pitch = radians(degrees), top = topOf(degrees), half = THICK / 2;
  return { boxes: [
    { center: [RAMP_FROM + (RAMP_LONG / 2) * Math.cos(pitch) + half * Math.sin(pitch), 0, (RAMP_LONG / 2) * Math.sin(pitch) - half * Math.cos(pitch)], half: [RAMP_LONG / 2, RAMP_HALF, half], pitch },
    { center: [top.x + SUMMIT / 2, 0, top.z / 2], half: [SUMMIT / 2, RAMP_HALF, top.z / 2] },
  ] };
}

export class Slope implements Tuned {
  live: Live = { time: 0, value: 0, speed: 0 };
  #player: Player; #degrees: number; #throttle = new Throttle(); #climbing = false; #endAt: number | null = null; #made = false; #tries = 0; #best = 0;
  constructor(player: Player, degrees: number) { this.#player = player; this.#degrees = degrees; this.reset(); }
  get player(): Player { return this.#player; }
  get setting(): number { return this.#degrees; }
  swap(player: Player, degrees: number): Player { const old = this.#player; this.#player = player; this.#degrees = degrees; this.#back(); return old; }
  reset(): void { this.#tries = 0; this.#best = 0; this.#back(); }
  move(move: Move): void { if (move.act !== 'leap') { if (this.#climbing) this.#throttle.move(move); return; } if (this.#climbing || this.#tries >= TRIES) return; this.#back(); this.#climbing = true; }
  async tick(): Promise<Call[]> {
    const { player } = this, { world } = player, over = this.#tries >= TRIES;
    // Đang chọn độ dốc thì mô phỏng dừng, để kéo thanh trượt không bị giật.
    if (!this.#climbing && !over) return [];
    const [speed] = this.#throttle.command(over || this.#endAt !== null);
    await player.step([speed, 0, clip(2 * (Math.atan2(-world.position[1], 1.5) - world.yaw), -0.6, 0.6)]);
    if (over) return [];
    const time = this.live.time + STEP;
    this.live = { time, value: this.#degrees, speed: this.#throttle.share };
    if (this.#endAt === null) {
      this.#made = world.position[0] >= topOf(this.#degrees).x;
      if (this.#made) this.#endAt = time + REST_SECONDS; else if (isDown(player)) this.#endAt = time + FALLEN_SECONDS; else if (time >= MOST_SECONDS) this.#endAt = time;
    }
    if (this.#endAt === null || time < this.#endAt) return [];
    const value = this.#made ? this.#degrees : 0, calls: Call[] = [{ call: 'try', value, fell: !this.#made && isDown(player) }];
    this.#climbing = false; this.#best = Math.max(this.#best, value);
    if (++this.#tries >= TRIES) calls.push({ call: 'done', value: this.#best || null, why: this.#best ? 'finish' : 'fell' });
    return calls;
  }
  #back(): void { putDown(this.#player, 'feet'); this.live = { time: 0, value: this.#degrees, speed: 0 }; this.#throttle = new Throttle(); this.#climbing = false; this.#endAt = null; this.#made = false; }
}
