/** Tay lái của người chơi: phím, nút trên màn và cần gạt ảo. Hàm thuần, không vẽ gì. */
export type Held = 'left' | 'right' | 'gas';
/** Mũi tên và WASD. Phím cách chạy hay nhảy là tùy trò, nên màn chơi tự xét. */
export const KEYS: Record<string, Held | undefined> = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'gas', KeyW: 'gas', Space: 'gas' };

/** Cần gạt đang ở đâu. x, y: chỗ của núm so với tâm, từ −1 tới 1, y hướng lên. turn: 1 là rẽ trái hết cỡ, −1 là rẽ phải hết cỡ. */
export interface Stick { x: number; y: number; turn: number; gas: boolean }
export const REST: Stick = { x: 0, y: 0, turn: 0, gas: false };
/** Quanh tâm có một vùng không tính, vì ngón tay cái không bao giờ đứng yên hẳn. */
const DEAD = 0.18;
/** Đẩy cần lên quá chừng này là chạy. */
const GO = 0.5;
/** Tay lái chia nấc, để rê ngón tay không gửi đi hàng trăm lệnh gần giống nhau. */
const NOTCHES = 20;
/** dx, dy: ngón tay cách tâm bao nhiêu px, dy hướng xuống như trên màn. withGas: trò này có chân ga. */
export function readStick(dx: number, dy: number, radius: number, withGas: boolean): Stick {
  const far = Math.hypot(dx, dy) / radius, within = far > 1 ? 1 / far : 1, x = (dx / radius) * within, y = withGas ? (-dy / radius) * within : 0, pushed = Math.max(0, Math.abs(x) - DEAD) / (1 - DEAD), turn = Math.round(pushed * NOTCHES) / NOTCHES;
  return { x, y: y === 0 ? 0 : y, turn: turn === 0 ? 0 : x > 0 ? -turn : turn, gas: y > GO };
}

/** Gộp phím, nút và cần gạt thành một lệnh lái. Bấm cả hai phím trái phải thì đi thẳng. */
export function steer(held: Record<Held, boolean>, stick: Stick): { turn: number; gas: boolean } { const keys = Number(held.left) - Number(held.right); return { turn: keys || (held.left ? 0 : stick.turn), gas: held.gas || stick.gas }; }
