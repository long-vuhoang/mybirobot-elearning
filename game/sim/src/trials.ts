/** Các bài đo của ba kỹ năng, chép từ scripts/eval_policy.py của mybipedal_rl_lab3 để so được từng cột với bảng của bản gốc.
 *  Trò chơi dùng lại phần lệnh; phần đo dùng để biết trình duyệt có chạy đúng policy không. */
import type { Player } from './engine.ts';
import { ROBOTS } from './robots.ts';
import type { SkillId } from './skills.ts';
import { type Scene, type Start, STEP_SECONDS, type World } from './world.ts';

export type Command = [number, number, number, number];
export type Random = () => number;
/** Một khung hình của lượt đo. */
export interface Shot { x: number; y: number; z: number; vx: number; vy: number; upright: number; yaw: number; force: [number, number]; bodyDown: boolean; soleZ: number; soleX: number }
export type Score = { success: boolean; fell: boolean } & Record<string, number | boolean>;
export interface Trial { skill: SkillId; name: string; seconds: number; scene?: Scene; start(random: Random): Start; command(world: World, time: number): Command; score(shots: readonly Shot[]): Score }

const EPS = 1e-6, REST: Command = [0, 0, 0, 0];
const { stand, outfits: { feet, skates } } = ROBOTS.biped;
const clip = (value: number, least: number, most: number): number => Math.max(least, Math.min(most, value));
const mean = (values: readonly number[]): number => values.reduce((sum, one) => sum + one, 0) / values.length;
const spread = (values: readonly number[]): number => { const middle = mean(values); return Math.sqrt(mean(values.map((one) => (one - middle) ** 2))); };
const frames = (seconds: number): number => Math.round(seconds / STEP_SECONDS);
const within = (random: Random, most: number): number => (2 * random() - 1) * most;
/** Ngã: thân nghiêng quá, hoặc có phần ngoài bàn chân chạm đất. */
const fell = (shots: readonly Shot[]): boolean => shots.some(({ upright, bodyDown }) => upright < 0.6 || bodyDown);
const flying = ({ force }: Shot): boolean => force[0] < 1 && force[1] < 1;
/** Đứng gần đúng tư thế, hơi nghiêng và lệch khớp một chút, mỗi lượt một khác. */
const nearly = (random: Random, height: number, tilt: number): Start => ({ height: height + 0.005, quat: [1, within(random, tilt) / 2, within(random, tilt) / 2, 0], joints: stand.map((one) => one + within(random, 0.05)) });

/** Bấm một cái, nghỉ, rồi giữ nút cho bốn cú liền. */
const PRESSES = [1.5, 5, 6.2, 7.4, 8.6], HOP_SECONDS = 1.2;
/** Lệnh nhảy: từ lúc bấm, policy cần biết đang ở đâu trong cú nhảy. height tính bằng mét. */
export const hopCommand = (sincePress: number, height: number): Command => (sincePress >= -EPS && sincePress < HOP_SECONDS - EPS ? [1, sincePress / HOP_SECONDS, 10 * height, 0] : REST);
export const hop = (height: number): Trial => ({
  skill: 'hop', name: `nhảy ${Math.round(100 * height)} cm`, seconds: 11,
  start: (random) => nearly(random, feet.standHeight, 0.07),
  command: (_, time) => hopCommand(time - (PRESSES.filter((press) => time >= press - EPS).at(-1) ?? Infinity), height),
  score: (shots) => {
    const rise = shots.map((shot) => (flying(shot) ? Math.min(shot.soleZ, shot.z - feet.standHeight) : 0)), jumps = PRESSES.map((press) => [frames(press), frames(press + HOP_SECONDS)] as const);
    const tops = jumps.map(([from, to]) => Math.max(...rise.slice(from, to))), down = fell(shots), first = shots[0]!, last = shots.at(-1)!;
    const still = shots.filter((_, i) => i >= frames(0.5) && !jumps.some(([from, to]) => i >= from && i < to));
    return { success: !down && Math.min(...tops) > 0.7 * height, fell: down, 'cao, cm': 100 * mean(tops), 'thấp nhất, cm': 100 * Math.min(...tops), 'bay, s': (shots.filter(flying).length * STEP_SECONDS) / PRESSES.length, 'trôi, cm': 100 * Math.hypot(last.x - first.x, last.y - first.y), 'nhấc chân khi không bấm, mm': 1000 * Math.max(...still.map(({ soleZ }) => soleZ)) };
  },
});

/** Mép bục thứ nhất cách chỗ đứng chừng này. */
const EDGE = 0.45;
/** Hai bục, bục sau ở xa gap và thấp hơn drop, mét. */
export const gapScene = (gap: number, drop: number): Scene => ({ bare: true, boxes: [{ center: [EDGE / 2 - 1, 0, -0.15], half: [EDGE / 2 + 1, 1.2, 0.15] }, { center: [EDGE + gap + 1, 0, -drop - 0.15], half: [1, 1.2, 0.15] }] });
export const gapCommand = (world: World, gap: number, drop: number): Command => [clip(EDGE - world.position[0], -1, 1), gap, drop, -world.yaw];
export const gapJump = (gap: number, drop: number): Trial => ({
  skill: 'gapJump', name: `khe ${Math.round(100 * gap)} cm, thấp ${Math.round(100 * drop)} cm`, seconds: 5, scene: gapScene(gap, drop),
  start: (random) => ({ ...nearly(random, feet.standHeight, 0.05), xy: [within(random, 0.3), within(random, 0.05)] }),
  command: (world) => gapCommand(world, gap, drop),
  score: (shots) => {
    const over = (shot: Shot): boolean => flying(shot) && Math.abs(shot.x - EDGE - gap / 2) < gap / 2 + 0.15, last = shots.at(-1)!;
    let longest = 0, run = 0;
    for (const shot of shots) { run = over(shot) ? run + 1 : 0; longest = Math.max(longest, run); }
    const down = fell(shots) || shots.some(({ soleZ }) => soleZ < -drop - 0.03), standing = shots.slice(-25).every(({ upright }) => upright > 0.95) && Math.abs(last.z + drop - feet.standHeight) < 0.04;
    return { success: !down && longest >= 3 && last.soleX > EDGE + gap && standing, fell: down, 'bay qua khe, s': longest * STEP_SECONDS, 'đứng sau khe, cm': 100 * (last.soleX - EDGE - gap) };
  },
});

/** Từ đứng yên lên tốc độ này, m/s. Sau bốn giây thì đổi sang hướng turn, rad. */
export const skateCommand = (world: World, speed: number, heading: number): Command => { const off = heading - world.yaw; return [speed, clip(Math.atan2(Math.sin(off), Math.cos(off)), -0.5, 0.5), 0, 0]; };
export const skate = (speed: number, turn: number): Trial => ({
  skill: 'skate', name: `trượt ${speed} m/s, rẽ ${turn}`, seconds: 10,
  start: (random) => nearly(random, skates.standHeight, 0.05),
  command: (world, time) => skateCommand(world, speed, time >= 4 ? turn : 0),
  score: (shots) => {
    const speeds = shots.slice(-frames(4)).map(({ vx, vy, yaw }) => vx * Math.cos(yaw) + vy * Math.sin(yaw)), off = mean(shots.slice(-frames(2)).map(({ yaw }) => Math.abs(yaw - turn))), down = fell(shots);
    return { success: !down && Math.abs(mean(speeds) - speed) < 0.15 && off < 0.2, fell: down, 'tốc độ, m/s': mean(speeds), 'dao động, m/s': spread(speeds), 'lệch hướng, rad': off, 'hai chân chạm đất, %': 100 * (shots.filter(({ force }) => force[0] > 1 && force[1] > 1).length / shots.length) };
  },
});

export const TRIALS: Trial[] = [
  ...[0.04, 0.06, 0.08, 0.1].map(hop),
  ...([[0.05, 0], [0.083, 0.022], [0.117, 0.044], [0.15, 0.067], [0.183, 0.089], [0.2, 0.1]] as const).map(([gap, drop]) => gapJump(gap, drop)),
  ...([[-0.5, 0], [-0.3, 0], [0, 0], [0.3, 0], [0.6, 0], [1, 0], [0.6, 0.5], [0.6, -0.5]] as const).map(([speed, turn]) => skate(speed, turn)),
];

export const shoot = (world: World): Shot => {
  const [x, y, z] = world.position, [vx, vy] = world.velocity, soles = world.soles();
  return { x, y, z, vx, vy, upright: world.upright, yaw: world.yaw, force: world.footForce, bodyDown: world.bodyDown(), soleZ: Math.min(...soles.map((sole) => sole[2])), soleX: Math.min(...soles.map((sole) => sole[0])) };
};
/** Chạy một lượt. player phải mở đúng kỹ năng và đúng bục của bài đo. */
export async function runTrial(player: Player, trial: Trial, random: Random): Promise<Score> {
  const shots: Shot[] = [];
  player.reset(trial.start(random));
  for (let i = 0; i < frames(trial.seconds); i++) { await player.step(trial.command(player.world, i * STEP_SECONDS)); shots.push(shoot(player.world)); }
  return trial.score(shots);
}
/** Dãy số ngẫu nhiên lặp lại được (mulberry32). */
export function seeded(seed: number): Random {
  let state = seed >>> 0;
  return () => { state = (state + 0x6d2b79f5) >>> 0; let mixed = Math.imul(state ^ (state >>> 15), 1 | state); mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed; return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296; };
}
