export type Reward = (angle: number, speed: number, torque: number) => number;
export interface Weights { up: number; spin: number; force: number }
/** Mỗi mẫu là [góc, tốc độ, mô-men]. */
export type Path = [angle: number, speed: number, torque: number][];
export interface Trial { stood: boolean; path: Path }
export interface Result { wins: number; meanTorque: number; curve: number[]; trials: Trial[] }

export const DT: number;
export const MAX_SPEED: number;
export const MAX_TORQUE: number;
export const EPISODES: number;
export const EPISODES_PER_CHUNK: number;
export const CARDS: { id: string; label: string; weights: Weights }[];
export function sin(x: number): number;
export function cos(x: number): number;
export function wrap(angle: number): number;
export function step(angle: number, speed: number, torque: number): [angle: number, speed: number];
export function weightedReward(weights: Weights): Reward;
export class Learner {
  constructor(reward: Reward, seed: number);
  reward: Reward;
  q: Float32Array;
  episodes: number;
  episode(): void;
  run(startAngle: number, steps?: number): Path;
  test(): Trial[];
  checkpoint(): number;
  finish(): void;
}
export function train(reward: Reward, seed: number): Result;
export function starsOf(results: Pick<Result, 'wins' | 'meanTorque'>[]): 0 | 1 | 2 | 3;
