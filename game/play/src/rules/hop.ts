/** Nhảy cao: bấm đúng lúc kim lực. Ba lượt, lấy lượt cao nhất. */
import { hopCommand } from 'game-sim';
import { type Call, isDown, Landing, type Live, type Match, type Move, outfits, type Player, putDown, STEP, TRIES } from './match.ts';

/** Lệnh nhảy cao bao nhiêu mét, từ lực yếu nhất tới mạnh nhất. Từ 0,2 trở lên, tức vùng đỏ của kim, bắt đầu có lượt ngã. */
const WEAKEST = 0.04, STRONGEST = 0.25;
/** Từ lúc bấm tới lúc đứng vững lại. Ngã thì cho nằm thêm một chút để học sinh kịp thấy. */
const JUMP_SECONDS = 1.7, FALLEN_SECONDS = 1.4;

export class Hop implements Match {
  readonly player: Player;
  live: Live = { time: 0, value: 0, speed: 0 };
  #jump: { from: number; height: number; fellAt: number | null } | null = null; #tries = 0; #best = 0; readonly #landing = new Landing();
  constructor(player: Player) { this.player = player; this.reset(); }
  reset(): void { putDown(this.player, 'feet'); this.live = { time: 0, value: 0, speed: 0 }; this.#jump = null; this.#tries = 0; this.#best = 0; }
  move(move: Move): void { if (move.act !== 'jump' || this.#jump || this.#tries >= TRIES) return; this.#jump = { from: this.live.time, height: WEAKEST + (STRONGEST - WEAKEST) * move.power, fellAt: null }; this.live = { ...this.live, value: 0 }; }
  async tick(): Promise<Call[]> {
    const { player } = this, { world } = player, jump = this.#jump, now = this.live.time;
    await player.step(hopCommand(jump ? now - jump.from : Infinity, jump?.height ?? 0));
    const time = now + STEP;
    this.live = { ...this.live, time };
    const landed: Call[] = this.#landing.touched(player) && jump?.fellAt === null ? [{ call: 'land' }] : [];
    if (!jump) return [];
    if (isDown(player)) jump.fellAt ??= time;
    // Chỉ tính lúc cả hai chân rời đất và thân cũng lên theo. Co chân lên thì không phải là nhảy.
    const [left, right] = world.footForce, rise = Math.min(...world.soles().map(([, , z]) => z), world.position[2] - outfits.feet.standHeight);
    if (jump.fellAt === null && left < 1 && right < 1) this.live = { ...this.live, value: Math.max(this.live.value, 100 * rise) };
    if (time < (jump.fellAt === null ? jump.from + JUMP_SECONDS : jump.fellAt + FALLEN_SECONDS)) return landed;
    const fell = jump.fellAt !== null, value = fell ? 0 : this.live.value, calls: Call[] = [...landed, { call: 'try', value, fell }];
    this.#jump = null; this.#best = Math.max(this.#best, value);
    if (++this.#tries >= TRIES) calls.push({ call: 'done', value: this.#best || null, why: this.#best ? 'finish' : 'fell' });
    else if (fell) putDown(player, 'feet');
    return calls;
  }
}
