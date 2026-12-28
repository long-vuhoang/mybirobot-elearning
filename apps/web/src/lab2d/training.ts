/** Huấn luyện con lắc theo từng khối 100 lượt để vẽ được đường cong. Hàm thuần: cùng phần thưởng và seed thì mọi máy ra cùng kết quả. */
import { cos, EPISODES, EPISODES_PER_CHUNK, Learner, type Reward, type Trial } from 'lab2d';

export interface Progress { episodes: number; /** Mỗi seed một đường, mỗi điểm là số lần đứng vững. */ curves: number[][]; /** Con lắc đang làm được gì, để vẽ trong lúc học. */ angle: number }
export interface Outcome {
  /** Mỗi seed một kết quả. */
  results: { wins: number; meanTorque: number }[];
  /** 10 lần thử của seed đầu. */
  trials: Trial[];
  /** Hai số đo để nhận xét, tính trên 10 lần thử của seed đầu. highest là cos của góc cao nhất: dưới 0 là chưa lên quá ngang. */
  meanSpeed: number; highest: number;
}

const meanOf = (trials: Trial[], measure: (speed: number, torque: number) => number): number => {
  let sum = 0, count = 0;
  for (const { path } of trials) for (const [, speed, torque] of path) { sum += measure(speed, torque); count++; }
  return sum / count;
};

export function* training(reward: Reward, seeds: readonly number[]): Generator<Progress, Outcome> {
  const learners = seeds.map((seed) => new Learner(reward, seed)), curves = seeds.map((): number[] => []);
  for (let episodes = EPISODES_PER_CHUNK; episodes <= EPISODES; episodes += EPISODES_PER_CHUNK) {
    learners.forEach((learner, k) => {
      for (let i = 0; i < EPISODES_PER_CHUNK; i++) learner.episode();
      curves[k]!.push(learner.checkpoint());
    });
    yield { episodes, curves: curves.map((curve) => [...curve]), angle: learners[0]!.run(Math.PI - 0.3, 60).at(-1)![0] };
  }
  const tests = learners.map((learner) => { learner.finish(); return learner.test(); }), trials = tests[0]!;
  return {
    results: tests.map((test) => ({ wins: test.filter((trial) => trial.stood).length, meanTorque: meanOf(test, (_, torque) => Math.abs(torque)) })),
    trials,
    meanSpeed: meanOf(trials, (speed) => Math.abs(speed)),
    highest: Math.max(...trials.flatMap(({ path }) => path.map(([angle]) => cos(angle)))),
  };
}
