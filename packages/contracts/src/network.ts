/** Các mức học sinh THPT chọn được cho mạng nơ-ron. Web, máy chấm và bộ kiểm tra nội dung dùng chung.
 *  Chỉ nhận giá trị trong danh sách, để không ai bắt máy chủ huấn luyện một mạng khổng lồ. */
import type { Lab2dLesson, NetworkSettings } from './types.ts';

type Choices = { [K in keyof NetworkSettings]: readonly NetworkSettings[K][] };
export const NETWORK_CHOICES = {
  pendulum: { hidden: [4, 16, 48, 64], learningRate: [0.0001, 0.001, 0.005, 0.05], games: [30, 60, 100, 150, 300] },
  cartpole: { hidden: [4, 8, 32, 64], learningRate: [0.0001, 0.0025, 0.05], games: [50, 100, 200, 400] },
} as const satisfies Record<Lab2dLesson['env'], Choices>;

/** Cả ba số đều nằm trong danh sách của đúng môi trường đó. */
export function isNetworkFor(env: Lab2dLesson['env'], value: unknown): value is NetworkSettings {
  const { hidden, learningRate, games } = (value ?? {}) as Partial<NetworkSettings>, choices: Choices = NETWORK_CHOICES[env];
  return choices.hidden.includes(hidden!) && choices.learningRate.includes(learningRate!) && choices.games.includes(games!);
}
