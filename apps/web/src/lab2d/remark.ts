/** Câu ở dải đáy và ở màn Kết quả. Nói về hành vi của con lắc trước, con số sau. Bảng điều kiện ở docs/07. */
import type { Lab2dLesson } from 'contracts';
import type { Voice } from '../lang/index.ts';
import type { Graded } from './stars.ts';
import { TEXT } from './text.ts';
import type { Outcome } from './training.ts';

const SPINNING = 3.5;

export function remarkOn({ stars: rules, seeds }: Pick<Lab2dLesson, 'stars' | 'seeds'>, outcome: Pick<Outcome, 'meanSpeed' | 'highest'>, { stars, measured, checks }: Graded, kid: boolean, voice: Voice): [title: string, text: string] {
  const say = TEXT.remark, { wins, meanTorque } = measured;
  const [title, text] = ((): string[] => {
    if (stars === 0) return outcome.meanSpeed > SPINNING ? say.spinning(kid, voice) : outcome.highest < 0 ? say.still(kid, voice) : say.almost(wins);
    if (stars === rules.length) return kid ? say.kidDone(voice) : say.done(wins, seeds.length);
    const missing = checks.find(({ passed }) => !passed)!.rule;
    return missing.rule === 'winsAtLeast' ? say.moreWins(wins, missing.wins) : say.lessTorque(wins, meanTorque, missing.nm);
  })() as [string, string];
  return [title, seeds.length > 1 && stars < rules.length ? text + say.worstOf(seeds.length) : text];
}

export interface ResultLine { label: string; value: string; passed: boolean }
export interface LabResult { stars: number; title: string; lines: ResultLine[]; closing: string }
export function resultOf({ stars, measured, checks }: Graded, kid: boolean): LabResult {
  const say = TEXT.result;
  return {
    stars, title: say.title, closing: say.closing(kid),
    lines: checks.map(({ rule, passed }) => (rule.rule === 'winsAtLeast'
      ? { passed, label: say.winsAtLeast(rule.wins), value: say.wins(measured.wins) }
      : { passed, label: say.torqueAtMost(rule.nm), value: say.torque(measured.meanTorque) })),
  };
}
