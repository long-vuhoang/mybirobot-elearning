/** Mạng nơ-ron nhỏ: hai lớp ẩn bằng nhau, ReLU, tối ưu bằng Adam. Viết tay để mọi máy ra cùng một mạng. */
import type { Random } from './numbers.ts';

const BETA1 = 0.9, BETA2 = 0.999, EPSILON = 1e-8;

/** Một lớp nối đủ. Trọng số xếp theo hàng: mỗi nơ-ron ra một hàng, cuối hàng là độ lệch. */
interface Layer { from: number; to: number; start: number }

export class Network {
  readonly weights: Float64Array;
  readonly #gradient: Float64Array;
  readonly #momentum: Float64Array;
  readonly #variance: Float64Array;
  readonly #layers: Layer[] = [];
  /** Giá trị của từng tầng ở lần chạy xuôi gần nhất. Tầng 0 là đầu vào. */
  readonly #values: Float64Array[];
  readonly #errors: Float64Array[];
  #decay1 = 1;
  #decay2 = 1;

  /** Trọng số đầu ngẫu nhiên trong ±spread ÷ √(số đầu vào của lớp). Lớp cuối nhân thêm last: nhỏ thì lúc đầu mạng chưa nghiêng về hành động nào. */
  constructor(inputs: number, hidden: number, outputs: number, random: Random, spread: number, last = 1) {
    const sizes = [inputs, hidden, hidden, outputs];
    let total = 0;
    for (let i = 0; i < 3; i++) { const from = sizes[i]!, to = sizes[i + 1]!; this.#layers.push({ from, to, start: total }); total += (from + 1) * to; }
    this.weights = new Float64Array(total);
    this.#gradient = new Float64Array(total);
    this.#momentum = new Float64Array(total);
    this.#variance = new Float64Array(total);
    this.#values = sizes.map((size) => new Float64Array(size));
    this.#errors = sizes.map((size) => new Float64Array(size));
    this.#layers.forEach(({ from, to, start }, i) => {
      const limit = (spread / Math.sqrt(from)) * (i === 2 ? last : 1);
      for (let n = 0; n < to; n++) for (let k = 0; k < from; k++) this.weights[start + n * (from + 1) + k] = (random() * 2 - 1) * limit;
    });
  }

  /** Mảng trả về được dùng lại ở lần gọi sau, cần giữ thì chép ra. */
  run(input: ArrayLike<number>, offset = 0): Float64Array {
    const { weights } = this, first = this.#values[0]!;
    for (let k = 0; k < first.length; k++) first[k] = input[offset + k]!;
    for (let i = 0; i < 3; i++) {
      const { from, to, start } = this.#layers[i]!, x = this.#values[i]!, y = this.#values[i + 1]!;
      let w = start;
      for (let n = 0; n < to; n++) {
        let sum = 0;
        for (let k = 0; k < from; k++) sum += weights[w + k]! * x[k]!;
        sum += weights[w + from]!;
        y[n] = i < 2 && sum < 0 ? 0 : sum;
        w += from + 1;
      }
    }
    return this.#values[3]!;
  }

  /** Cộng dồn gradient cho lần run vừa rồi. slope là đạo hàm của sai số theo từng đầu ra. */
  learn(slope: ArrayLike<number>): void {
    const { weights } = this, gradient = this.#gradient, last = this.#errors[3]!;
    for (let n = 0; n < last.length; n++) last[n] = slope[n]!;
    for (let i = 2; i >= 0; i--) {
      const { from, to, start } = this.#layers[i]!, x = this.#values[i]!, y = this.#values[i + 1]!, error = this.#errors[i + 1]!, below = this.#errors[i]!;
      below.fill(0);
      let w = start;
      for (let n = 0; n < to; n++) {
        const e = i < 2 && y[n]! <= 0 ? 0 : error[n]!;
        if (e !== 0) {
          for (let k = 0; k < from; k++) { gradient[w + k]! += e * x[k]!; below[k]! += e * weights[w + k]!; }
          gradient[w + from]! += e;
        }
        w += from + 1;
      }
    }
  }

  /** Một bước Adam với gradient đã cộng dồn, độ dài không quá maxNorm. */
  update(rate: number, maxNorm: number): void {
    const { weights } = this, gradient = this.#gradient, momentum = this.#momentum, variance = this.#variance;
    let square = 0;
    for (let i = 0; i < gradient.length; i++) square += gradient[i]! * gradient[i]!;
    const norm = Math.sqrt(square), scale = norm > maxNorm ? maxNorm / norm : 1;
    this.#decay1 *= BETA1;
    this.#decay2 *= BETA2;
    const step = rate / (1 - this.#decay1), spread = 1 / (1 - this.#decay2);
    for (let i = 0; i < gradient.length; i++) {
      const g = gradient[i]! * scale, m = BETA1 * momentum[i]! + (1 - BETA1) * g, v = BETA2 * variance[i]! + (1 - BETA2) * g * g;
      momentum[i] = m;
      variance[i] = v;
      weights[i]! -= (step * m) / (Math.sqrt(v * spread) + EPSILON);
    }
    gradient.fill(0);
  }

  copyFrom(other: Network): void { this.weights.set(other.weights); }
}
