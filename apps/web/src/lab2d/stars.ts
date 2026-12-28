/** Chấm sao bằng số đo, không bao giờ bằng điểm thưởng do học sinh viết. Máy chấm ở giai đoạn 4 phải dùng đúng các hàm này. */
import type { Lab2dLesson, Lab2dRule } from 'contracts';
import { starsFrom } from 'scoring';
import type { SeedResult } from './training.ts';

type Scored<R> = R extends unknown ? Omit<R, 'trials' | 'meanSpeed' | 'highest'> : never;
export type Measured =
  /** Số lần đứng vững của seed kém nhất, và mô-men trung bình của seed đầu, N·m. */
  | { env: 'pendulum'; wins: number; meanTorque: number }
  /** Số bước giữ được: trung bình mọi seed, và của seed kém nhất. */
  | { env: 'cartpole'; steps: number; leastSteps: number };
export interface Check { rule: Lab2dRule; passed: boolean }
export interface Graded { stars: number; measured: Measured; checks: Check[] }

export function measure(results: readonly Scored<SeedResult>[]): Measured {
  const [first] = results;
  if (first!.env === 'pendulum') return { env: 'pendulum', wins: Math.min(...results.map((result) => (result as { wins: number }).wins)), meanTorque: first!.meanTorque };
  const steps = results.map((result) => (result as { steps: number }).steps);
  return { env: 'cartpole', steps: steps.reduce((sum, n) => sum + n, 0) / steps.length, leastSteps: Math.min(...steps) };
}
export function passes(rule: Lab2dRule, measured: Measured): boolean {
  if (measured.env === 'cartpole') return rule.rule === 'meanStepsAtLeast' && (rule.everySeed ? measured.leastSteps : measured.steps) >= rule.steps;
  return rule.rule === 'winsAtLeast' ? measured.wins >= rule.wins : rule.rule === 'meanTorqueAtMost' && measured.meanTorque <= rule.nm;
}

export function grade({ stars }: Pick<Lab2dLesson, 'stars'>, results: readonly Scored<SeedResult>[]): Graded {
  const measured = measure(results);
  return { stars: starsFrom(stars.map((group) => group.every((rule) => passes(rule, measured)))), measured, checks: stars.flat().map((rule) => ({ rule, passed: passes(rule, measured) })) };
}
