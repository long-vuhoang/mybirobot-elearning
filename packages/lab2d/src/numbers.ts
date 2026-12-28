/**
 * Số học cho ra cùng kết quả trên mọi trình duyệt và máy chủ.
 * Chuẩn JavaScript chỉ bảo đảm cộng, trừ, nhân, chia và Math.sqrt giống nhau từng bit.
 * Vì vậy trong gói này không dùng Math.sin, Math.cos, Math.exp, Math.log, Math.tanh hay Math.pow.
 */
const PI = Math.PI;

const sinTaylor = (x: number): number => { const z = x * x; return x * (1 - z / 6 * (1 - z / 20 * (1 - z / 42 * (1 - z / 72 * (1 - z / 110 * (1 - z / 156)))))); };
/** x trong khoảng −π đến π. */
export const sin = (x: number): number => (x > PI / 2 ? sinTaylor(PI - x) : x < -PI / 2 ? sinTaylor(-PI - x) : sinTaylor(x));
export const cos = (x: number): number => sinTaylor(PI / 2 - Math.abs(x));
/** Đưa góc về khoảng −π đến π. */
export const wrap = (angle: number): number => { let a = (angle + PI) % (2 * PI); if (a < 0) a += 2 * PI; return a - PI; };

/** e mũ x: chia x cho 1024, khai triển, rồi bình phương mười lần. */
export function exp(x: number): number {
  const z = Math.max(-700, Math.min(700, x)) / 1024;
  let y = 1 + z * (1 + z / 2 * (1 + z / 3 * (1 + z / 4 * (1 + z / 5 * (1 + z / 6)))));
  for (let i = 0; i < 10; i++) y *= y;
  return y;
}
export const sigmoid = (x: number): number => 1 / (1 + exp(-x));

export type Random = () => number;
/** Bộ sinh số ngẫu nhiên có seed (mulberry32), từ 0 đến dưới 1. */
export function random(seed: number): Random {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
