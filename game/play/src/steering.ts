/** Tay lái của người chơi: phím, nút trên màn và hai cần gạt ảo. Hàm thuần, không vẽ gì. */
import type { Stick } from '../../build/src/pad/index.ts';

export type Held = 'left' | 'right' | 'gas' | 'back' | 'sideLeft' | 'sideRight';
export const FREE: Record<Held, boolean> = { left: false, right: false, gas: false, back: false, sideLeft: false, sideRight: false };
/** Mũi tên và WASD, thêm Q, E để đi ngang. Phím cách chạy hay nhảy là tùy trò, nên màn chơi tự xét. */
export const KEYS: Record<string, Held | undefined> = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'gas', KeyW: 'gas', Space: 'gas', ArrowDown: 'back', KeyS: 'back', KeyQ: 'sideLeft', KeyE: 'sideRight' };

/** turn: 1 là rẽ trái hết cỡ. ahead: 1 là tiến, −1 là lùi. side: 1 là đi ngang sang trái. gas: giữ nút chạy, càng giữ càng nhanh. */
export interface Drive { turn: number; gas: boolean; ahead: number; side: number }
const both = (one: number, other: number): number => { const sum = Math.max(-1, Math.min(1, one + other)); return sum === 0 ? 0 : sum; };
/** Gộp phím, nút và cần gạt thành một lệnh lái. Cần trái: tiến lùi và rẽ. Cần phải: tiến lùi và đi ngang. Phím được ưu tiên, bấm hai phím ngược nhau thì triệt tiêu. */
export function steer(held: Record<Held, boolean>, left: Stick, right: Stick): Drive {
  const pair = (one: Held, other: Held, lever: number): number => (held[one] || held[other] ? Number(held[one]) - Number(held[other]) : lever === 0 ? 0 : lever);
  return { turn: pair('left', 'right', -left.x), gas: held.gas, ahead: held.back ? (held.gas ? 0 : -1) : both(left.y, right.y), side: pair('sideLeft', 'sideRight', -right.x) };
}
