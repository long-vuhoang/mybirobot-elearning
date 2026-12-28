/** Con lắc học bằng DQN. Vật lý theo Gymnasium Pendulum-v1, cách học theo dqn.py của CleanRL nhưng ít bước và mạng nhỏ hơn. */
import { Network } from './network.ts';
import { cos, type Random, random, sin, wrap } from './numbers.ts';
import { Best, largest, ROUNDS, type Settings, type Training, TRIALS } from './training.ts';

export type Reward = (angle: number, speed: number, torque: number) => number;
export interface Weights { up: number; spin: number; force: number }
/** Mỗi mẫu là [góc, tốc độ, mô-men]. */
export type PendulumPath = [angle: number, speed: number, torque: number][];
export interface PendulumTrial { stood: boolean; path: PendulumPath }

export const PENDULUM_DT = 0.05;
export const PENDULUM_SETTINGS: Settings = { hidden: 48, learningRate: 0.005, games: 150 };
const MAX_SPEED = 8, TORQUES = [-2, -1, 0, 1, 2], ACTIONS = TORQUES.length, INPUTS = 3;
/** Giữ mỗi mô-men chừng này bước, để một quyết định đủ dài mà thấy được hậu quả. */
const HOLD = 3, DECISIONS = 67;
const MEMORY = 10_000, BATCH = 32, LEARN_EVERY = 2, WARM_UP = 300, SYNC_EVERY = 250, DISCOUNT = 0.97, LEAST_EXPLORE = 0.05, EXPLORE_SHARE = 0.4, LEAST_RATE = 0.01, MAX_NORM = 10;

/** Một bước vật lý. angle = 0 là đứng thẳng ở đỉnh, đơn vị rad. torque tính bằng N·m. */
export function stepPendulum(angle: number, speed: number, torque: number): [angle: number, speed: number] {
  const v = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, speed + (15 * sin(angle) + 3 * torque) * PENDULUM_DT));
  return [wrap(angle + v * PENDULUM_DT), v];
}

/** Phần thưởng ba trọng số cho lớp 5 và THCS. up trong [0,1], spin trong [-1,1], force trong [0,1]. */
export const weightedReward = ({ up, spin, force }: Weights): Reward => (angle, speed, torque) =>
  up * (1 + cos(angle)) * (1 + cos(angle)) / 4 + spin * speed * speed / 64 - force * torque * torque / 4;

/** Ba thẻ phần thưởng của lớp 5. */
export const CARDS: { id: string; label: string; weights: Weights }[] = [
  { id: 'spin', label: 'Quay thật nhanh', weights: { up: 0, spin: 1, force: 0 } },
  { id: 'still', label: 'Nằm yên', weights: { up: 0, spin: -1, force: 1 } },
  { id: 'up', label: 'Hướng lên trên', weights: { up: 1, spin: 0, force: 0 } },
];

function* everyState(reward: Reward): Generator<number> {
  for (let angle = -3; angle <= 3; angle += 0.5) for (let speed = -8; speed <= 8; speed += 2) for (const torque of TORQUES) yield reward(angle, speed, torque);
}
const highestOf = (values: Float64Array): number => { let best = 0; for (let a = 1; a < values.length; a++) if (values[a]! > values[best]!) best = a; return best; };

export class PendulumLearner {
  readonly #reward: Reward;
  readonly #scale: number;
  readonly #settings: Settings;
  readonly #random: Random;
  readonly #network: Network;
  readonly #target: Network;
  readonly #seen = new Float64Array(MEMORY * INPUTS);
  readonly #next = new Float64Array(MEMORY * INPUTS);
  readonly #action = new Uint8Array(MEMORY);
  readonly #gain = new Float64Array(MEMORY);
  readonly #best = new Best();
  readonly #slope = new Float64Array(ACTIONS);
  #decisions = 0;
  #games = 0;
  #loss = 0;
  #updates = 0;

  constructor(reward: Reward, seed: number, settings: Settings) {
    this.#reward = reward;
    this.#scale = 1 / largest(everyState(reward));
    this.#settings = settings;
    this.#random = random(seed);
    this.#network = new Network(INPUTS, settings.hidden, ACTIONS, this.#random, 1);
    this.#target = new Network(INPUTS, settings.hidden, ACTIONS, this.#random, 1);
    this.#target.copyFrom(this.#network);
  }

  game(): void {
    const next = this.#random, explore = Math.max(LEAST_EXPLORE, 1 - ((1 - LEAST_EXPLORE) * this.#games) / (EXPLORE_SHARE * this.#settings.games));
    let angle = next() * 2 * Math.PI - Math.PI, speed = next() * 2 - 1;
    for (let k = 0; k < DECISIONS; k++) {
      const at = this.#decisions % MEMORY;
      this.#write(this.#seen, at, angle, speed);
      const action = next() < explore ? Math.floor(next() * ACTIONS) : highestOf(this.#network.run(this.#seen, at * INPUTS));
      let gain = 0;
      for (let i = 0; i < HOLD; i++) { gain += this.#reward(angle, speed, TORQUES[action]!); [angle, speed] = stepPendulum(angle, speed, TORQUES[action]!); }
      this.#write(this.#next, at, angle, speed);
      this.#action[at] = action;
      this.#gain[at] = (gain * this.#scale) / HOLD;
      this.#decisions++;
      if (this.#decisions >= WARM_UP && this.#decisions % LEARN_EVERY === 0) this.#learn();
      if (this.#decisions % SYNC_EVERY === 0) this.#target.copyFrom(this.#network);
    }
    this.#games++;
  }

  /** Chạy bằng mạng hiện tại, không thử ngẫu nhiên. 200 mẫu là 10 giây. */
  run(start: number, steps = 200): PendulumPath {
    const path: PendulumPath = [], input = new Float64Array(INPUTS);
    let angle = start, speed = 0, torque = 0;
    for (let i = 0; i < steps; i++) {
      if (i % HOLD === 0) { this.#write(input, 0, angle, speed); torque = TORQUES[highestOf(this.#network.run(input))]!; }
      path.push([angle, speed, torque]);
      [angle, speed] = stepPendulum(angle, speed, torque);
    }
    return path;
  }

  /** 10 lần thử từ gần đáy. Đứng vững: 2 giây cuối luôn lệch đỉnh dưới 0,3 rad. */
  test(): PendulumTrial[] {
    return Array.from({ length: TRIALS }, (_, i) => { const path = this.run(Math.PI - 0.5 + i * 0.1); return { stood: path.slice(160).every(([angle]) => Math.abs(angle) < 0.3), path }; });
  }

  /** Thử 10 lần, giữ lại mạng nếu tốt nhất, và trả về số đo của đợt vừa xong. */
  checkpoint(): { score: number; loss: number } {
    const score = this.test().filter(({ stood }) => stood).length, loss = this.#updates ? this.#loss / this.#updates : 0;
    this.#best.offer(score, this.#network.weights);
    this.#loss = this.#updates = 0;
    return { score, loss };
  }
  restoreBest(): void { this.#network.weights.set(this.#best.weights); }

  #write(into: Float64Array, at: number, angle: number, speed: number): void {
    into[at * INPUTS] = cos(angle);
    into[at * INPUTS + 1] = sin(angle);
    into[at * INPUTS + 2] = speed / MAX_SPEED;
  }

  #learn(): void {
    const stored = Math.min(this.#decisions, MEMORY), slope = this.#slope;
    for (let i = 0; i < BATCH; i++) {
      const at = Math.floor(this.#random() * stored), later = this.#target.run(this.#next, at * INPUTS), goal = this.#gain[at]! + DISCOUNT * later[highestOf(later)]!;
      const action = this.#action[at]!, miss = this.#network.run(this.#seen, at * INPUTS)[action]! - goal;
      slope.fill(0);
      slope[action] = (2 * miss) / BATCH;
      this.#network.learn(slope);
      this.#loss += (miss * miss) / BATCH;
    }
    // Giảm dần về 0, khác dqn.py. Không giảm thì mạng còn dao động lúc kết thúc, và mô-men trung bình thành chuyện may rủi.
    this.#network.update(this.#settings.learningRate * Math.max(LEAST_RATE, 1 - this.#games / this.#settings.games), MAX_NORM);
    this.#updates++;
  }
}

/** Huấn luyện trọn vẹn một seed. Trả về 10 lần thử của mạng tốt nhất. */
export function* trainPendulum(reward: Reward, seed: number, settings: Settings = PENDULUM_SETTINGS): Training<PendulumPath, PendulumTrial[]> {
  const learner = new PendulumLearner(reward, seed, settings);
  for (let games = 1, round = 0; games <= settings.games; games++) {
    learner.game();
    const share = games / settings.games, reached = Math.floor(share * ROUNDS + 1e-9);
    if (reached > round) { round = reached; yield { share, games, ...learner.checkpoint(), path: learner.run(Math.PI - 0.3) }; } else yield null;
  }
  learner.restoreBest();
  return learner.test();
}
