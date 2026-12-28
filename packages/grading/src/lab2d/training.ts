/** Huấn luyện một seed theo từng đợt. Hàm thuần: cùng bài nộp và seed thì mọi máy ra cùng kết quả. */
import type { Lab2dLesson } from 'contracts';
import { type CartPath, CARTPOLE_SETTINGS, cos, PENDULUM_SETTINGS, type PendulumPath, type PendulumTrial, type Round, trainCart, trainPendulum } from 'lab2d';
import { cartRewardOf, type Lab2dPayload, pendulumRewardOf } from './reward.ts';

export type Env = Lab2dLesson['env'];
export type Play = { env: 'pendulum'; path: PendulumPath } | { env: 'cartpole'; path: CartPath };
/** Một đợt học của một seed, đủ để vẽ. */
export interface Shown extends Pick<Round<unknown>, 'share' | 'games' | 'score' | 'loss'> { play: Play }

/** meanSpeed và highest để nhận xét. highest là cos của góc cao nhất: dưới 0 là chưa lên quá ngang. */
export type SeedResult =
  | { env: 'pendulum'; wins: number; meanTorque: number; meanSpeed: number; highest: number; trials: PendulumTrial[] }
  | { env: 'cartpole'; steps: number; trials: CartPath[] };
/** Mỗi seed một kết quả, theo thứ tự trong bài. */
export type Outcome = SeedResult[];

const average = (values: number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length;

/** null là vẫn đang học, chưa hết đợt. */
export function* training(env: Env, payload: Lab2dPayload, seed: number): Generator<Shown | null, SeedResult> {
  const network = payload.mode === 'code' ? payload.network : undefined;
  if (env === 'cartpole') {
    const run = trainCart(cartRewardOf(payload), seed, network ?? CARTPOLE_SETTINGS);
    for (;;) {
      const step = run.next();
      if (step.done) return { env, trials: step.value, steps: average(step.value.map((path) => path.length)) };
      yield step.value && { ...only(step.value), play: { env, path: step.value.path } };
    }
  }
  const run = trainPendulum(pendulumRewardOf(payload), seed, network ?? PENDULUM_SETTINGS);
  for (;;) {
    const step = run.next();
    if (!step.done) { yield step.value && { ...only(step.value), play: { env, path: step.value.path } }; continue; }
    const trials = step.value, samples = trials.flatMap(({ path }) => path);
    return {
      env, trials, wins: trials.filter(({ stood }) => stood).length,
      meanTorque: average(samples.map(([, , torque]) => Math.abs(torque))), meanSpeed: average(samples.map(([, speed]) => Math.abs(speed))),
      highest: samples.reduce((most, [angle]) => Math.max(most, cos(angle)), -1),
    };
  }
}
const only = ({ share, games, score, loss }: Round<unknown>): Omit<Shown, 'play'> => ({ share, games, score, loss });
