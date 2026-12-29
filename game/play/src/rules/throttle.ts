/** Chân ga và tay lái, dùng chung cho các trò chạy bằng policy đi bộ: giữ nút thì tăng tốc, thả ra thì chậm lại. */
import { clip, type Move, STEP } from './match.ts';

/** Thang tốc độ. Đo với policy đi bộ trên đường phẳng, mỗi mức mười lượt: 1,6 m/s hiếm khi ngã, 1,9 ngã một nửa, 2,6 lần nào cũng ngã. */
export const TOP_SPEED = 2.6;
const PICK_UP = 0.45, SLOW_DOWN = 0.9;
/** Cần gạt thì khác nút giữ: hành trình ngắn, đẩy một cái là hết cỡ, nên có mức tối đa riêng. Đo mười lượt mỗi kiểu, vừa chạy 1,4 m/s vừa rẽ hoặc đi ngang hết cỡ: không lần nào ngã. */
const LEVER = { ahead: 1.4, back: 0.6, side: 0.5, pickUp: 0.8 };
/** Dưới mức này thì policy đứng tại chỗ, không đi ngang. */
const LEAST_SIDE = 0.3;
/** Quay nhanh nhất, rad/s, tùy đang chạy nhanh bao nhiêu. Gần như đứng yên thì quay thoải mái. Đang đi thì 0,8: cao hơn nữa thì lái bóng vào khung khó hẳn, mười hai ván chỉ được vài bàn. Chạy 1,9 m/s mà rẽ hết cỡ thì mười lượt ngã cả mười. */
const TURNS: readonly (readonly [speed: number, turn: number])[] = [[0.15, 1.2], [0.45, 0.8], [1.4, 0.8], [1.9, 0.6]];
const mostTurn = (speed: number): number => { const next = TURNS.findIndex(([at]) => speed < at); if (next === 0) return TURNS[0]![1]; if (next < 0) return TURNS.at(-1)![1]; const [from, a] = TURNS[next - 1]!, [to, b] = TURNS[next]!; return a + ((b - a) * (speed - from)) / (to - from); };
/** Lệnh quay tăng dần, rad/s mỗi giây. Bẻ lái giật cục ở 1,4 m/s thì mười sáu ván ngã hai. */
const TURN_PICK_UP = 5;
const near = (now: number, want: number, most: number): number => now + clip(want - now, -most, most);

export class Throttle {
  #gas = false; #turn = 0; #ahead = 0; #side = 0; #speed = 0; #slide = 0; #yaw = 0;
  move(move: Move): void { if (move.act === 'gas') this.#gas = move.on; if (move.act === 'steer') this.#turn = move.turn; if (move.act === 'walk') { this.#ahead = move.ahead; this.#side = move.side; } }
  /** 0 là đứng yên, 1 là hết thang. */
  get share(): number { return Math.abs(this.#speed) / TOP_SPEED; }
  /** Lệnh cho policy đi bộ ở 20 ms tới. over: hết ván, robot tự chậm lại. */
  command(over: boolean): [number, number, number] {
    const lever = over ? 0 : this.#ahead * (this.#ahead > 0 ? LEVER.ahead : LEVER.back), gas = this.#gas && !over, faster = Math.abs(lever) > Math.abs(this.#speed) && lever * this.#speed >= 0;
    this.#speed = gas && this.#speed >= 0 ? Math.min(TOP_SPEED, this.#speed + PICK_UP * STEP) : near(this.#speed, gas ? 0 : lever, (faster ? LEVER.pickUp : SLOW_DOWN) * STEP);
    this.#slide = near(this.#slide, over || !this.#side ? 0 : Math.sign(this.#side) * (LEAST_SIDE + (LEVER.side - LEAST_SIDE) * Math.abs(this.#side)), LEVER.pickUp * STEP);
    this.#yaw = near(this.#yaw, over ? 0 : this.#turn * mostTurn(Math.abs(this.#speed)), TURN_PICK_UP * STEP);
    return [this.#speed, this.#slide, this.#yaw];
  }
}
