/** Câu ở dải đáy và ở màn Kết quả. Nói về hành vi trước, con số sau. Bảng điều kiện ở docs/07. */
import type { Lab2dLesson, Lab2dRule } from 'contracts';
import type { Voice } from '../lang/index.ts';
import type { Graded, Measured } from './stars.ts';
import { TEXT } from './text.ts';
import type { SeedResult } from './training.ts';

const SPINNING = 3.5;
type Said = readonly [title: string, text: string];
/** Kết quả của seed đầu, chỉ cần phần để nhận xét. */
export type First = Pick<Extract<SeedResult, { env: 'pendulum' }>, 'env' | 'meanSpeed' | 'highest'> | { env: 'cartpole' };

export function remarkOn({ stars: rules, seeds }: Pick<Lab2dLesson, 'stars' | 'seeds'>, first: First, { stars, measured, checks }: Graded, kid: boolean, voice: Voice): Said {
  const missing = stars < rules.length ? checks.find(({ passed }) => !passed)?.rule : undefined;
  if (measured.env === 'cartpole') return onCart(measured, stars, missing, seeds.length);
  const say = TEXT.remark, { wins, meanTorque } = measured, { meanSpeed, highest } = first as Extract<First, { env: 'pendulum' }>;
  const [title, text] = ((): readonly string[] => {
    if (stars === 0) return meanSpeed > SPINNING ? say.spinning(kid, voice) : highest < 0 ? say.still(kid, voice) : say.almost(wins);
    if (missing?.rule === 'winsAtLeast') return say.moreWins(wins, missing.wins);
    if (missing?.rule === 'meanTorqueAtMost') return say.lessTorque(wins, meanTorque, missing.nm);
    return kid ? say.kidDone(voice) : say.done(wins, seeds.length);
  })() as [string, string];
  return [title, missing && seeds.length > 1 ? text + say.worstOf(seeds.length) : text];
}

function onCart({ steps, leastSteps }: Extract<Measured, { env: 'cartpole' }>, stars: number, missing: Lab2dRule | undefined, seeds: number): Said {
  const say = TEXT.cart;
  if (missing?.rule !== 'meanStepsAtLeast') return say.done(leastSteps, seeds);
  return missing.everySeed ? say.everySeed(steps, leastSteps, missing.steps) : stars ? say.moreSteps(steps, missing.steps) : say.fell(steps, missing.steps);
}

export interface ResultLine { label: string; value: string; passed: boolean }
export interface LabResult { stars: number; title: string; lines: ResultLine[]; closing: string }
export function resultOf({ stars, measured, checks }: Graded, kid: boolean): LabResult {
  const say = TEXT.result, cart = measured.env === 'cartpole';
  return { stars, title: cart ? say.cartTitle : say.title, closing: cart ? say.cartClosing : say.closing(kid), lines: checks.map(({ rule, passed }) => ({ passed, ...lineOf(rule, measured) })) };
}
function lineOf(rule: Lab2dRule, measured: Measured): Omit<ResultLine, 'passed'> {
  const say = TEXT.result;
  if (measured.env === 'cartpole') return rule.rule === 'meanStepsAtLeast' ? { label: say.stepsAtLeast(rule.steps, rule.everySeed), value: say.steps(rule.everySeed ? measured.leastSteps : measured.steps) } : { label: '', value: '' };
  if (rule.rule === 'winsAtLeast') return { label: say.winsAtLeast(rule.wins), value: say.wins(measured.wins) };
  return { label: rule.rule === 'meanTorqueAtMost' ? say.torqueAtMost(rule.nm) : '', value: say.torque(measured.meanTorque) };
}
