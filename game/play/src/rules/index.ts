/** Mở ván của từng trò. */
import type { Engine, SkillId } from 'game-sim';
import { boxesOf, Gap, GAP } from './gap.ts';
import { Hop } from './hop.ts';
import type { GameId, Match } from './match.ts';
import { Race } from './race.ts';
import { Skate } from './skate.ts';

const SKILL: Record<GameId, SkillId> = { race: 'walk', hop: 'hop', gap: 'gapJump', skate: 'skate' };
export async function openMatch(engine: Engine, id: GameId): Promise<Match> {
  const player = await engine.play(SKILL[id], id === 'gap' ? boxesOf(GAP.first) : undefined);
  return id === 'race' ? new Race(player) : id === 'hop' ? new Hop(player) : id === 'gap' ? new Gap(player, GAP.first) : new Skate(player);
}
/** Dời hai bục cho khe rộng cm. */
export async function widenGap(engine: Engine, match: Gap, cm: number): Promise<void> { match.widen(await engine.play(SKILL.gap, boxesOf(cm)), cm).dispose(); }

export { boxesOf, dropOf, EDGE, Gap, GAP } from './gap.ts';
export { TRIES } from './hop.ts';
export type { Call, GameId, Live, Match, Move } from './match.ts';
export { RACE_METERS, ROAD_HALF } from './race.ts';
export { GATE_HALF, GATES, MISS_SECONDS, type Pace, PACES, Skate, SKATE_METERS } from './skate.ts';
