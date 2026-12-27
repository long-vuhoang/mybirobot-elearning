import type { PoseFrame } from 'mybirobot-sdk';

const NUMBERS_PER_POSE = 7;

/**
 * Nhận khung hình từ mô phỏng (tối đa 60 lần/giây) và nội suy cho nhịp vẽ của màn hình.
 * Không cấp phát bộ nhớ khi vẽ. Chậm hơn mô phỏng đúng một khung hình.
 */
export class PoseBuffer {
  #previous: { at: number; frame: PoseFrame } | null = null;
  #latest: { at: number; frame: PoseFrame } | null = null;
  #out = new Float32Array(0);

  push(frame: PoseFrame, now: number): void {
    const sameScene = this.#latest?.frame.poses.length === frame.poses.length && frame.time >= this.#latest.frame.time;
    this.#previous = sameScene ? this.#latest : null;
    this.#latest = { at: now, frame };
    if (this.#out.length !== frame.poses.length) this.#out = new Float32Array(frame.poses.length);
  }

  clear(): void { this.#previous = null; this.#latest = null; }

  /** Vị trí tại thời điểm vẽ, 7 số mỗi hình: x y z qw qx qy qz. Mảng trả về được dùng lại ở lần gọi sau. */
  sample(now: number): Float32Array | null {
    if (!this.#latest) return null;
    const { poses } = this.#latest.frame;
    if (!this.#previous) { this.#out.set(poses); return this.#out; }
    const interval = Math.max(1, this.#latest.at - this.#previous.at);
    const k = Math.min(1, (now - this.#latest.at) / interval);
    const before = this.#previous.frame.poses;
    for (let i = 0; i < poses.length; i += NUMBERS_PER_POSE) this.#blend(before, poses, i, k);
    return this.#out;
  }

  #blend(a: Float32Array, b: Float32Array, i: number, k: number): void {
    const out = this.#out;
    for (let n = i; n < i + 3; n++) out[n] = a[n]! + (b[n]! - a[n]!) * k;
    const dot = a[i + 3]! * b[i + 3]! + a[i + 4]! * b[i + 4]! + a[i + 5]! * b[i + 5]! + a[i + 6]! * b[i + 6]!;
    const sign = dot < 0 ? -1 : 1;
    let length = 0;
    for (let n = i + 3; n < i + 7; n++) {
      out[n] = a[n]! * (1 - k) + b[n]! * k * sign;
      length += out[n]! * out[n]!;
    }
    const scale = 1 / Math.sqrt(length);
    for (let n = i + 3; n < i + 7; n++) out[n]! *= scale;
  }
}
