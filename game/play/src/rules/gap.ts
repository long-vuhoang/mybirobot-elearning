/** Nhảy qua khe: người chơi chọn khe rộng bao nhiêu, robot tự chạy đà rồi nhảy. Ba lượt, lấy khe rộng nhất qua được. */
import { gapCommand, gapScene, type Scene } from 'game-sim';
import { type Call, isDown, Landing, type Live, type Move, type Player, putDown, type Range, STEP, TRIES, type Tuned } from './match.ts';

/** Bề rộng khe, cm. Đo mỗi mức hai mươi lượt: 33 cm qua hết, 36 được 19, 40 được 12, 45 được 2. */
export const GAP: Range = { least: 10, most: 50, first: 20, safe: 33, risky: 38 };
/** Mép bục thứ nhất, mét, như trong gapScene của game-sim. */
export const EDGE = 0.45;
/** Bục sau thấp hơn bục trước, mét. */
export const dropOf = (cm: number): number => Math.min(0.1, cm / 200);
export const gapOf = (cm: number): Scene => gapScene(cm / 100, dropOf(cm));
const LEAP_SECONDS = 3.2, FALLEN_SECONDS = 1.2;

export class Gap implements Tuned {
  live: Live = { time: 0, value: 0, speed: 0 };
  #player: Player; #cm: number; #leaping = false; #fellAt: number | null = null; #tries = 0; #best = 0; #landing = new Landing();
  constructor(player: Player, cm: number) { this.#player = player; this.#cm = cm; this.reset(); }
  get player(): Player { return this.#player; }
  get setting(): number { return this.#cm; }
  swap(player: Player, cm: number): Player { const old = this.#player; this.#player = player; this.#cm = cm; this.#back(); return old; }
  reset(): void { this.#tries = 0; this.#best = 0; this.#back(); }
  move(move: Move): void { if (move.act !== 'leap' || this.#leaping || this.#tries >= TRIES) return; this.#back(); this.#leaping = true; }
  async tick(): Promise<Call[]> {
    const { player } = this, { world } = player, over = this.#tries >= TRIES;
    // Policy này không biết đứng chờ: chưa bấm thì mô phỏng dừng hẳn.
    if (!this.#leaping && !over) return [];
    await player.step(gapCommand(world, this.#cm / 100, dropOf(this.#cm)));
    if (over) return [];
    const landed: Call[] = this.#landing.touched(player) && this.#fellAt === null ? [{ call: 'land' }] : [];
    const time = this.live.time + STEP;
    this.live = { time, value: this.#cm, speed: 0 };
    if (isDown(player) || world.position[2] < 0.1) this.#fellAt ??= time;
    if (time < (this.#fellAt === null ? LEAP_SECONDS : this.#fellAt + FALLEN_SECONDS)) return landed;
    const fell = this.#fellAt !== null || Math.min(...world.soles().map(([x]) => x)) < EDGE + this.#cm / 100, value = fell ? 0 : this.#cm, calls: Call[] = [...landed, { call: 'try', value, fell }];
    this.#leaping = false; this.#best = Math.max(this.#best, value);
    if (++this.#tries >= TRIES) calls.push({ call: 'done', value: this.#best || null, why: this.#best ? 'finish' : 'fell' });
    return calls;
  }
  #back(): void { putDown(this.#player, 'feet', [-0.25, 0]); this.live = { time: 0, value: this.#cm, speed: 0 }; this.#leaping = false; this.#fellAt = null; }
}
