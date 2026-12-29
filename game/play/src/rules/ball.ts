/** Sân bóng: đẩy bóng vào khung thành nhanh nhất. Chạy nhanh thì bóng văng lệch, đi chậm thì chắc mà lâu. */
import type { Scene } from 'game-sim';
import { type Call, isDown, type Live, type Match, type Move, type Player, putDown, STEP, type Why } from './match.ts';
import { Throttle } from './throttle.ts';

/** Khung thành cách vạch xuất phát bao xa, và nửa bề rộng, mét. Khung ở 4,5 m và hẹp hơn thì đi chậm cũng ít khi vào. */
export const GOAL_METERS = 3.5, GOAL_HALF = 0.9;
export const PITCH_HALF = 1.8, BALL_RADIUS = 0.11;
const MOST_SECONDS = 60;
/** Bóng nặng 300 g, đặt lệch sang bên. Mỗi cách lái đo tám lượt chậm tay khác nhau: không lái thì không bao giờ vào, đuổi thẳng theo bóng vào hai tới năm lần, vòng ra phía ngoài rồi đẩy về khung vào năm tới tám lần.
 *  Đặt gần giữa hơn thì cứ giữ nút chạy, không lái, bóng cũng vào sau 4,3 giây. Sau khung có tường chắn cho bóng khỏi lăn mất. */
export const PITCH: Scene = { ball: { at: [1.1, 0.2, BALL_RADIUS], radius: BALL_RADIUS, mass: 0.3 }, boxes: [{ center: [GOAL_METERS + 0.6, 0, 0.2], half: [0.05, GOAL_HALF, 0.2] }] };

export class BallGame implements Match {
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
    const time = this.live.time + STEP, [x, y] = player.world.ball!, end = (value: number | null, why: Why): Call[] => { this.#over = true; return [{ call: 'done', value, why }]; };
    this.live = { time, value: time, speed: this.#throttle.share };
    // Cả quả bóng qua vạch mới tính, như luật bóng đá.
    if (x - BALL_RADIUS >= GOAL_METERS) return Math.abs(y) < GOAL_HALF ? end(time, 'finish') : end(null, 'missed');
    if (isDown(player)) return end(null, 'fell');
    if (Math.abs(y) > PITCH_HALF || x < -1) return end(null, 'missed');
    return time >= MOST_SECONDS ? end(null, 'late') : [];
  }
}
