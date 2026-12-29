/** Đọc cần gạt ảo. Hàm thuần, không vẽ gì. */

/** x sang phải, y lên trên, từ −1 tới 1. */
export interface Stick { x: number; y: number }
export const REST: Stick = { x: 0, y: 0 };
/** Quanh tâm có một vùng không tính, vì ngón tay cái không bao giờ đứng yên hẳn. */
const DEAD = 0.18;
/** Chia nấc, để rê ngón tay không gửi đi hàng trăm lệnh gần giống nhau. */
const NOTCHES = 20;
const settle = (value: number): number => { const size = Math.round((Math.max(0, Math.abs(value) - DEAD) / (1 - DEAD)) * NOTCHES) / NOTCHES; return size === 0 ? 0 : Math.sign(value) * size; };

/** dx, dy: ngón tay cách tâm bao nhiêu px, dy hướng xuống như trên màn. climbs: cần này có đẩy lên xuống. knob: núm vẽ ở đâu. pushed: lệnh gửi đi. */
export function readStick(dx: number, dy: number, radius: number, climbs: boolean): { knob: Stick; pushed: Stick } {
  const across = dx / radius, up = climbs ? -dy / radius : 0, far = Math.max(1, Math.hypot(across, up)), knob = { x: across / far, y: up / far };
  return { knob, pushed: { x: settle(knob.x), y: settle(knob.y) } };
}
