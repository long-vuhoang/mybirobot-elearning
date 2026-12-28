/** Phần giống nhau của hai cách huấn luyện: ba núm chỉnh, báo tiến độ, giữ mạng tốt nhất. */
export interface Settings { hidden: number; learningRate: number; games: number }
/** Mỗi lần huấn luyện chia thành chừng này đợt, sau mỗi đợt thử 10 lần. */
export const ROUNDS = 30, TRIALS = 10;

export interface Round<P> {
  /** Đã qua bao nhiêu phần của quá trình, từ trên 0 đến 1. */
  share: number;
  games: number;
  /** Con lắc: số lần đứng vững. Xe đẩy: số bước giữ được, trung bình 10 lần. */
  score: number;
  /** Sai số trung bình của mạng trong đợt. */
  loss: number;
  /** Một lần chơi thử của mạng lúc đó. */
  path: P;
}
/** null là vẫn đang học, chưa hết đợt: để nơi gọi biết chương trình không bị treo. */
export type Training<P, R> = Generator<Round<P> | null, R>;

/** Giữ mạng có kết quả cao nhất. Hòa thì lấy mạng mới hơn. */
export class Best {
  #score = Number.NEGATIVE_INFINITY;
  #weights: Float64Array = new Float64Array();
  offer(score: number, weights: Float64Array): void { if (score >= this.#score) { this.#score = score; this.#weights = weights.slice(); } }
  get weights(): Float64Array { return this.#weights; }
}

/** Số lớn nhất hàm phần thưởng có thể cho, để chia. Không chia thì tốc độ học phù hợp phụ thuộc cách học sinh viết hàm. */
export function largest(values: Iterable<number>): number {
  let most = 0;
  for (const value of values) most = Math.max(most, Math.abs(value));
  return most || 1;
}
export function finish<P, R>(training: Training<P, R>): { rounds: Round<P>[]; result: R } {
  const rounds: Round<P>[] = [];
  for (;;) { const step = training.next(); if (step.done) return { rounds, result: step.value }; if (step.value) rounds.push(step.value); }
}
