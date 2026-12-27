const MAX_LAG_MS = 100;

/** Giữ mô phỏng chạy đúng tốc độ hiển thị. Máy chậm thì mô phỏng chậm theo, không chạy bù. */
export class Pacer {
  #speed = 1;
  #paused = false;
  #wake: (() => void) | null = null;
  #origin: { wall: number; sim: number } | null = null;

  set speed(value: number) { this.#speed = value; this.#origin = null; }
  pause(): void { this.#paused = true; }
  resume(): void { this.#paused = false; this.release(); }
  /** Đánh thức lệnh đang chờ, dùng khi hủy hoặc bắt đầu lại. */
  release(): void { this.#origin = null; this.#wake?.(); this.#wake = null; }

  async waitUntil(simulationTime: number): Promise<void> {
    if (this.#paused) await new Promise<void>((resolve) => { this.#wake = resolve; });
    const now = performance.now();
    if (!this.#origin || simulationTime < this.#origin.sim) this.#origin = { wall: now, sim: simulationTime };
    const delay = this.#origin.wall + ((simulationTime - this.#origin.sim) * 1000) / this.#speed - now;
    if (delay < -MAX_LAG_MS) this.#origin = { wall: now, sim: simulationTime };
    if (delay > 1) await new Promise((resolve) => setTimeout(resolve, delay));
    else if (delay < -20) await new Promise((resolve) => setTimeout(resolve, 0));
  }
}
