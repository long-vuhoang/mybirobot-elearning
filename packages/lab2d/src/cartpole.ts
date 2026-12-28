/** Con lắc trên xe học bằng PPO. Vật lý theo Gymnasium CartPole-v1, cách học theo ppo.py của CleanRL nhưng ít bước và mạng nhỏ hơn. */
import { Network } from './network.ts';
import { cos, type Random, random, sigmoid, sin } from './numbers.ts';
import { Best, largest, ROUNDS, type Settings, type Training, TRIALS } from './training.ts';

export type CartState = [position: number, speed: number, angle: number, spin: number];
/** force dương là đẩy sang phải, N. */
export type CartReward = (position: number, speed: number, angle: number, spin: number, force: number) => number;
/** Mỗi mẫu là [vị trí xe, góc gậy, lực]. */
export type CartPath = [position: number, angle: number, force: number][];

export const CARTPOLE_DT = 0.02, MOST_STEPS = 500, TRACK_LIMIT = 2.4;
export const CARTPOLE_SETTINGS: Settings = { hidden: 32, learningRate: 0.0025, games: 200 };
const FORCE = 10, GRAVITY = 9.8, POLE_MASS = 0.1, HALF_POLE = 0.5, TOTAL_MASS = 1.1, ANGLE_LIMIT = (12 * 2 * Math.PI) / 360, INPUTS = 4;
const CARTS = 4, STEPS = 128, SAMPLES = CARTS * STEPS, MOST_UPDATES = 60, EPOCHS = 4, BATCH = SAMPLES / 4;
const DISCOUNT = 0.99, TRACE = 0.95, CLIP = 0.2, ENTROPY = 0.01, MAX_NORM = 0.5;
/** Tổng phần thưởng về sau lớn gấp 100 lần phần thưởng một bước. Thu nhỏ lại thì mạng giá trị đoán kịp trong ít bước. */
const REWARD_SIZE = 0.02;
/** Mười lần thử luôn bắt đầu từ cùng mười trạng thái, để so được các mạng với nhau. */
const TEST_SEED = 2026;

export function stepCart([x, v, angle, spin]: CartState, force: number): CartState {
  const s = sin(angle), c = cos(angle), push = (force + POLE_MASS * HALF_POLE * spin * spin * s) / TOTAL_MASS;
  const turn = (GRAVITY * s - c * push) / (HALF_POLE * (4 / 3 - (POLE_MASS * c * c) / TOTAL_MASS)), slide = push - (POLE_MASS * HALF_POLE * turn * c) / TOTAL_MASS;
  return [x + CARTPOLE_DT * v, v + CARTPOLE_DT * slide, angle + CARTPOLE_DT * spin, spin + CARTPOLE_DT * turn];
}
export const hasFallen = ([x, , angle]: CartState): boolean => Math.abs(x) > TRACK_LIMIT || Math.abs(angle) > ANGLE_LIMIT;
const startOf = (next: Random): CartState => [next() * 0.1 - 0.05, next() * 0.1 - 0.05, next() * 0.1 - 0.05, next() * 0.1 - 0.05];

function* everyState(reward: CartReward): Generator<number> {
  for (const x of [-2.4, -1.2, 0, 1.2, 2.4]) for (const v of [-2, 0, 2]) for (const angle of [-0.2, -0.1, 0, 0.1, 0.2]) for (const spin of [-2, 0, 2]) for (const force of [-FORCE, FORCE]) yield reward(x, v, angle, spin, force);
}

export class CartLearner {
  readonly #reward: CartReward;
  readonly #scale: number;
  readonly #settings: Settings;
  readonly #random: Random;
  readonly #policy: Network;
  readonly #critic: Network;
  readonly #best = new Best();
  readonly #carts: { state: CartState; steps: number }[];
  readonly #seen = new Float64Array(SAMPLES * INPUTS);
  readonly #right = new Uint8Array(SAMPLES);
  readonly #chance = new Float64Array(SAMPLES);
  readonly #value = new Float64Array(SAMPLES);
  readonly #gain = new Float64Array(SAMPLES);
  readonly #ended = new Uint8Array(SAMPLES);
  readonly #edge = new Float64Array(SAMPLES);
  readonly #order = Uint16Array.from({ length: SAMPLES }, (_, i) => i);
  games = 0;
  updates = 0;
  #loss = 0;
  #losses = 0;

  constructor(reward: CartReward, seed: number, settings: Settings) {
    this.#reward = reward;
    this.#scale = REWARD_SIZE / largest(everyState(reward));
    this.#settings = settings;
    this.#random = random(seed);
    this.#policy = new Network(INPUTS, settings.hidden, 1, this.#random, Math.sqrt(6), 0.01);
    this.#critic = new Network(INPUTS, settings.hidden, 1, this.#random, Math.sqrt(6));
    this.#carts = Array.from({ length: CARTS }, () => ({ state: startOf(this.#random), steps: 0 }));
  }

  get share(): number { return Math.min(1, Math.max(this.games / this.#settings.games, this.updates / MOST_UPDATES)); }

  /** Chơi 128 bước với mỗi xe, rồi học bốn lượt trên những gì vừa thấy. Trả lại quyền điều khiển sau mỗi lượt. */
  *update(): Generator<null> {
    const rate = this.#settings.learningRate * (1 - this.updates / MOST_UPDATES);
    this.#play();
    yield null;
    for (let epoch = 0; epoch < EPOCHS; epoch++) { this.#shuffle(); for (let from = 0; from < SAMPLES; from += BATCH) this.#learn(from, rate); yield null; }
    this.updates++;
  }

  #play(): void {
    const next = this.#random, seen = this.#seen;
    for (let c = 0; c < CARTS; c++) {
      const cart = this.#carts[c]!;
      for (let t = 0; t < STEPS; t++) {
        const at = c * STEPS + t;
        seen.set(cart.state, at * INPUTS);
        const chance = sigmoid(this.#policy.run(cart.state)[0]!), right = next() < chance, force = right ? FORCE : -FORCE;
        this.#value[at] = this.#critic.run(cart.state)[0]!;
        this.#right[at] = right ? 1 : 0;
        this.#chance[at] = right ? chance : 1 - chance;
        cart.state = stepCart(cart.state, force);
        cart.steps++;
        const [x, v, angle, spin] = cart.state, fell = hasFallen(cart.state), over = cart.steps >= MOST_STEPS;
        this.#gain[at] = this.#reward(x, v, angle, spin, force) * this.#scale;
        this.#ended[at] = fell || over ? 1 : 0;
        // Hết giờ không phải là đổ: phần sau vẫn đáng giá như mạng ước lượng.
        this.#edge[at] = fell ? 0 : over || t === STEPS - 1 ? this.#critic.run(cart.state)[0]! : 0;
        if (fell || over) { this.games++; cart.state = startOf(next); cart.steps = 0; }
      }
    }
    this.#judge();
  }

  /** Lợi thế của từng quyết định theo GAE. Ghi vào gain, còn edge thành giá trị mà mạng cần đoán. */
  #judge(): void {
    for (let c = 0; c < CARTS; c++) {
      let trace = 0;
      for (let t = STEPS - 1; t >= 0; t--) {
        const at = c * STEPS + t, ends = this.#ended[at] === 1, later = ends || t === STEPS - 1 ? this.#edge[at]! : this.#value[at + 1]!;
        trace = this.#gain[at]! + DISCOUNT * later - this.#value[at]! + (ends ? 0 : DISCOUNT * TRACE * trace);
        this.#gain[at] = trace;
        this.#edge[at] = trace + this.#value[at]!;
      }
    }
  }

  #shuffle(): void {
    const order = this.#order;
    for (let i = SAMPLES - 1; i > 0; i--) { const j = Math.floor(this.#random() * (i + 1)), kept = order[i]!; order[i] = order[j]!; order[j] = kept; }
  }

  #learn(from: number, rate: number): void {
    const batch = this.#order.subarray(from, from + BATCH);
    let mean = 0, square = 0;
    for (const at of batch) mean += this.#gain[at]! / BATCH;
    for (const at of batch) square += (this.#gain[at]! - mean) * (this.#gain[at]! - mean) / BATCH;
    const spread = Math.sqrt(square) + 1e-8, slope = [0];
    for (const at of batch) {
      const advantage = (this.#gain[at]! - mean) / spread, logit = this.#policy.run(this.#seen, at * INPUTS)[0]!, p = sigmoid(logit), right = this.#right[at] === 1;
      const ratio = (right ? p : 1 - p) / this.#chance[at]!, clipped = advantage > 0 ? ratio > 1 + CLIP : ratio < 1 - CLIP;
      // Đạo hàm theo logit: của tỉ số là tỉ số × (hành động − p), của entropy là −logit × p × (1 − p).
      slope[0] = ((clipped ? 0 : -advantage * ratio * ((right ? 1 : 0) - p)) + ENTROPY * logit * p * (1 - p)) / BATCH;
      this.#policy.learn(slope);
      const miss = this.#critic.run(this.#seen, at * INPUTS)[0]! - this.#edge[at]!;
      slope[0] = miss / BATCH;
      this.#critic.learn(slope);
      this.#loss += (miss * miss) / BATCH;
    }
    this.#losses++;
    this.#policy.update(rate, MAX_NORM);
    this.#critic.update(rate, MAX_NORM);
  }

  /** Mười lần thử, luôn đẩy về phía mạng thấy có lợi hơn, tới khi đổ hoặc đủ 500 bước. */
  test(): CartPath[] {
    const next = random(TEST_SEED);
    return Array.from({ length: TRIALS }, () => {
      const path: CartPath = [];
      let state = startOf(next);
      while (path.length < MOST_STEPS && !hasFallen(state)) { const force = this.#policy.run(state)[0]! > 0 ? FORCE : -FORCE; path.push([state[0], state[2], force]); state = stepCart(state, force); }
      return path;
    });
  }

  checkpoint(): { score: number; loss: number; path: CartPath } {
    const paths = this.test(), score = meanSteps(paths), loss = this.#losses ? this.#loss / this.#losses : 0;
    this.#best.offer(score, this.#policy.weights);
    this.#loss = this.#losses = 0;
    return { score, loss, path: paths[0]! };
  }
  restoreBest(): void { this.#policy.weights.set(this.#best.weights); }
}

export const meanSteps = (paths: readonly CartPath[]): number => paths.reduce((sum, path) => sum + path.length, 0) / paths.length;

/** Huấn luyện trọn vẹn một seed. Dừng khi đủ số ván, hoặc sau 60 lần cập nhật vì ván càng về sau càng dài. */
export function* trainCart(reward: CartReward, seed: number, settings: Settings = CARTPOLE_SETTINGS): Training<CartPath, CartPath[]> {
  const learner = new CartLearner(reward, seed, settings);
  for (let round = 0; learner.share < 1;) {
    yield* learner.update();
    const reached = Math.floor(learner.share * ROUNDS + 1e-9);
    if (reached > round) { round = reached; yield { share: learner.share, games: Math.min(learner.games, settings.games), ...learner.checkpoint() }; }
  }
  learner.restoreBest();
  return learner.test();
}
