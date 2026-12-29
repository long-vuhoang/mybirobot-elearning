/** Mở ván của từng trò. */
import type { Engine, Scene, SkillId } from 'game-sim';
import { BallGame, PITCH } from './ball.ts';
import { Gap, GAP, gapOf } from './gap.ts';
import { Hop } from './hop.ts';
import type { GameId, Match, Player, Range, Tuned, TunedId } from './match.ts';
import { Race } from './race.ts';
import { Skate } from './skate.ts';
import { Slope, SLOPE, slopeOf } from './slope.ts';
import { Terrain, TERRAIN } from './terrain.ts';

/** Policy nào, cảnh nào, luật nào. */
const OPEN: Record<GameId, { skill: SkillId; scene?: Scene; make(player: Player): Match }> = {
  race: { skill: 'walk', make: (player) => new Race(player) },
  hop: { skill: 'hop', make: (player) => new Hop(player) },
  gap: { skill: 'gapJump', scene: gapOf(GAP.first), make: (player) => new Gap(player, GAP.first) },
  skate: { skill: 'skate', make: (player) => new Skate(player) },
  slope: { skill: 'walk', scene: slopeOf(SLOPE.first), make: (player) => new Slope(player, SLOPE.first) },
  terrain: { skill: 'walk', scene: TERRAIN, make: (player) => new Terrain(player) },
  ball: { skill: 'walk', scene: PITCH, make: (player) => new BallGame(player) },
};
export async function openMatch(engine: Engine, id: GameId): Promise<Match> { const { skill, scene, make } = OPEN[id]; return make(await engine.play(skill, scene)); }

const TUNED: Record<TunedId, { range: Range; sceneOf(setting: number): Scene }> = { gap: { range: GAP, sceneOf: gapOf }, slope: { range: SLOPE, sceneOf: slopeOf } };
export const isTuned = (id: GameId): id is TunedId => id in TUNED;
export const rangeOf = (id: TunedId): Range => TUNED[id].range;
/** Đổi độ khó: dựng cảnh khác, đưa robot sang, dọn cảnh cũ. */
export async function tune(engine: Engine, id: TunedId, match: Tuned, setting: number): Promise<void> { match.swap(await engine.play(OPEN[id].skill, TUNED[id].sceneOf(setting)), setting).dispose(); }

export { BALL_RADIUS, GOAL_HALF, GOAL_METERS, PITCH, PITCH_HALF } from './ball.ts';
export { dropOf, EDGE } from './gap.ts';
export { type Call, type GameId, type Live, type Match, type Move, type Range, TRIES, type Tuned, type TunedId, type Why } from './match.ts';
export { RACE_METERS, ROAD_HALF } from './race.ts';
export { GATE_HALF, GATES, MISS_SECONDS, type Pace, PACES, Skate, SKATE_METERS } from './skate.ts';
export { RAMP_FROM, RAMP_HALF, RAMP_LONG, slopeOf, topOf } from './slope.ts';
export { roughAt, STONES, TERRAIN_FROM, TERRAIN_HALF, TERRAIN_METERS } from './terrain.ts';
