/** Chấm sao bằng số đo của con lắc, không bao giờ bằng điểm thưởng do học sinh viết. Máy chấm ở giai đoạn 4 phải dùng đúng các hàm này. */
import type { Lab2dLesson, Lab2dRule } from 'contracts';
import { starsFrom } from 'scoring';
import type { Outcome } from './training.ts';

export interface Measured { /** Số lần đứng vững của seed kém nhất. */ wins: number; /** Mô-men trung bình của seed đầu, N·m. */ meanTorque: number }
export interface Check { rule: Lab2dRule; passed: boolean }
export interface Graded { stars: number; measured: Measured; checks: Check[] }

export const measure = ({ results }: Pick<Outcome, 'results'>): Measured => ({ wins: Math.min(...results.map(({ wins }) => wins)), meanTorque: results[0]!.meanTorque });
export const passes = (rule: Lab2dRule, { wins, meanTorque }: Measured): boolean => (rule.rule === 'winsAtLeast' ? wins >= rule.wins : meanTorque <= rule.nm);

export function grade({ stars }: Pick<Lab2dLesson, 'stars'>, outcome: Pick<Outcome, 'results'>): Graded {
  const measured = measure(outcome);
  return { stars: starsFrom(stars.map((group) => group.every((rule) => passes(rule, measured)))), measured, checks: stars.flat().map((rule) => ({ rule, passed: passes(rule, measured) })) };
}
