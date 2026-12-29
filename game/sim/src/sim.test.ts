/** So với một lượt ghi từ mã gốc bằng Python (tools/reference.py): cùng chỗ bắt đầu thì phải đi cùng một đường, từng 20 ms một. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { before, describe, test } from 'node:test';
import type { Engine } from './engine.ts';
import { openEngine } from './node.ts';
import { ROBOTS } from './robots.ts';
import { SKILLS, type SkillId } from './skills.ts';
import { runTrial, seeded, shoot, TRIALS } from './trials.ts';

interface Recorded { case: number; nq: number; steps: number; states: string; commands: string; actions: string; feet: string }
const { skills } = JSON.parse(readFileSync(new URL('../assets/reference.json', import.meta.url), 'utf8')) as { skills: Record<SkillId, Recorded> };
/** Các hàng số float64 gói trong base64. */
const rows = (packed: string, count: number): number[][] => { const all = new Float64Array(Uint8Array.from(Buffer.from(packed, 'base64')).buffer), wide = all.length / count; return Array.from({ length: count }, (_, i) => [...all.slice(i * wide, (i + 1) * wide)]); };
const apart = (a: ArrayLike<number>, b: ArrayLike<number>): number => { assert.equal(a.length, b.length); return Array.from(a).reduce((most, one, i) => Math.max(most, Math.abs(one - b[i]!)), 0); };

let engine: Engine;
before(async () => { engine = await openEngine(); });

describe('ba policy của mybipedal_rl_lab3', () => {
  for (const id of Object.keys(skills) as SkillId[]) test(`${id}: chạy liền ba giây, từng bước trùng với bản gốc`, async () => {
    const { case: at, nq, steps, ...packed } = skills[id], trial = TRIALS.filter(({ skill }) => skill === id)[at]!, { stand } = ROBOTS.biped;
    const states = rows(packed.states, steps + 1), commands = rows(packed.commands, steps), actions = rows(packed.actions, steps), feet = rows(packed.feet, steps);
    const player = await engine.play(id, trial.scene), { world, brain } = player;
    world.data.qpos.set(states[0]!.slice(0, nq));
    world.data.qvel.set(states[0]!.slice(nq));
    world.refresh();
    let flew = false;
    for (let i = 0; i < steps; i++) {
      const command = trial.command(world, i * 0.02), target = await brain.think(world, command);
      world.step(target);
      const shot = shoot(world), [left, right, sole, down] = feet[i]!;
      assert.ok(apart(command, commands[i]!) < 1e-5, `bước ${i}: lệnh`);
      assert.ok(apart(target.map((one, j) => (one - stand[j]!) / SKILLS[id].actionScale), actions[i]!) < 1e-4, `bước ${i}: quyết định của policy`);
      assert.ok(apart(world.data.qpos, states[i + 1]!.slice(0, nq)) < 1e-4, `bước ${i}: vị trí`);
      assert.ok(Math.abs(shot.soleZ - sole!) < 1e-4 && shot.bodyDown === (down === 1), `bước ${i}: bàn chân`);
      assert.deepEqual(shot.force.map((one) => one > 1), [left! > 1, right! > 1], `bước ${i}: chân nào chạm đất`);
      flew ||= left! < 1 && right! < 1;
    }
    assert.equal(flew, id !== 'skate', 'đoạn ghi phải có lúc bay lên, trừ trượt patin');
    player.dispose();
  });

  test('mười tám trường hợp của eval_policy.py: không lần nào ngã, đạt hay không cũng giống bảng gốc', async () => {
    for (const trial of TRIALS) {
      const player = await engine.play(trial.skill, trial.scene);
      for (const seed of [1, 2, 3]) {
        const { success, fell } = await runTrial(player, trial, seeded(seed));
        assert.equal(fell, false, trial.name);
        // Policy trượt patin không giữ được 0,3 và 1,0 m/s: bảng gốc đạt 16 trên 100 và 0 trên 100.
        if (trial.name !== 'trượt 0.3 m/s, rẽ 0') assert.equal(success, trial.name !== 'trượt 1 m/s, rẽ 0', trial.name);
      }
      player.dispose();
    }
  });
  test('cùng một chỗ bắt đầu thì lần nào cũng ra đúng từng số, kể cả sau khi chơi lượt khác', async () => {
    const trial = TRIALS[0]!, player = await engine.play(trial.skill), first = await runTrial(player, trial, seeded(5));
    await runTrial(player, trial, seeded(6));
    assert.deepEqual(await runTrial(player, trial, seeded(5)), first);
    player.dispose();
  });
  test('đi bộ: giữ được tốc độ đặt ra, tới 1,6 m/s vẫn đứng vững, đặt quá nhanh thì ngã', async () => {
    const player = await engine.play('walk'), { world } = player, { stand, outfits } = ROBOTS.biped;
    const go = async (speed: number): Promise<{ far: number; fell: boolean }> => {
      player.reset({ height: outfits.feet.standHeight, quat: [1, 0, 0, 0], joints: stand });
      let from = 0;
      for (let i = 0; i < 400; i++) { const time = i * 0.02; if (i === 200) from = world.position[0]; await player.step([Math.min(speed, 0.6 * time), 0, Math.max(-0.5, Math.min(0.5, -2 * world.yaw))]); if (world.upright < 0.6 || world.bodyDown()) return { far: 0, fell: true }; }
      return { far: world.position[0] - from, fell: false };
    };
    for (const speed of [0.5, 1, 1.5]) { const { far, fell } = await go(speed); assert.equal(fell, false, `${speed} m/s`); assert.ok(Math.abs(far / 4 - speed) < 0.25, `đặt ${speed} m/s, đi ${far / 4}`); }
    assert.equal((await go(2.6)).fell, true);
    player.dispose();
  });
  test('báo chỗ đứng của từng thân, bánh xe chỉ có khi mang patin', async () => {
    const feet = await engine.play('hop'), skates = await engine.play('skate');
    assert.equal(feet.world.bodies[0], 'base_link');
    assert.deepEqual(skates.world.bodies.filter((name) => !feet.world.bodies.includes(name)), ['left_front_wheel', 'left_rear_wheel', 'right_front_wheel', 'right_rear_wheel']);
    const poses = feet.world.poses();
    assert.equal(poses.length, feet.world.bodies.length * 7);
    assert.ok(apart([...poses.slice(0, 7)], [...feet.world.position, 1, 0, 0, 0]) < 1e-6);
    feet.dispose(); skates.dispose();
  });
  test('bóng: rơi xuống rồi nằm yên trên sàn, chạm đất không bị tính là robot ngã, đặt lại thì về chỗ cũ', async () => {
    const at = [1.5, 0.2, 0.4] as const, player = await engine.play('hop', { ball: { at, radius: 0.11, mass: 0.3 } }), { world } = player;
    assert.deepEqual([world.bodies.at(-1), [...world.ball!]], ['ball', [...at]]);
    for (let i = 0; i < 150; i++) await player.step([0, 0, 0, 0]);
    assert.ok(Math.abs(world.ball![2] - 0.11) < 0.01 && !world.bodyDown() && world.upright > 0.95);
    player.reset({ height: ROBOTS.biped.outfits.feet.standHeight, quat: [1, 0, 0, 0], joints: ROBOTS.biped.stand });
    assert.deepEqual([...world.ball!], [...at]);
    player.dispose();
  });
  test('dốc: khối nghiêng lên phía trước, robot đứng trên đó vẫn là đứng', async () => {
    const pitch = 0.12, player = await engine.play('walk', { boxes: [{ center: [1.5, 0, 1.5 * Math.sin(pitch) - 0.05], half: [1.5, 1, 0.05], pitch }] }), { world } = player;
    player.reset({ height: ROBOTS.biped.outfits.feet.standHeight, quat: [1, 0, 0, 0], joints: ROBOTS.biped.stand, xy: [-0.6, 0] });
    for (let i = 0; i < 300 && world.position[0] < 2; i++) { await player.step([Math.min(1, i * 0.02), 0, -2 * world.yaw]); assert.equal(world.bodyDown(), false); }
    assert.ok(world.position[0] >= 2 && world.position[2] > 0.5, `lên cao dần: ${world.position}`);
    player.dispose();
  });
  test('mất điện: robot mềm nhũn rồi sụp xuống trong ba giây; đặt lại và có điện thì đứng vững, bước được', async () => {
    const player = await engine.play('walk'), { world } = player, start = { height: ROBOTS.biped.outfits.feet.standHeight, quat: [1, 0, 0, 0], joints: ROBOTS.biped.stand };
    player.reset(start);
    for (let i = 0; i < 150; i++) world.step(null);
    assert.ok(world.bodyDown() && world.position[2] < 0.2, `còn cao ${world.position[2]} m`);
    player.reset(start);
    for (let i = 0; i < 250; i++) { await player.step([Math.min(0.5, i * 0.015), 0, 0]); assert.equal(world.bodyDown(), false); }
    assert.ok(world.upright > 0.95 && world.position[0] > 1);
    player.dispose();
  });
  test('không có bục phía trước thì rơi, và máy đo biết là ngã', async () => {
    const trial = TRIALS.find(({ skill }) => skill === 'gapJump')!, player = await engine.play('gapJump', { bare: true, boxes: trial.scene!.boxes!.slice(0, 1) });
    const { success, fell } = await runTrial(player, trial, seeded(1));
    assert.deepEqual({ success, fell }, { success: false, fell: true });
    player.dispose();
  });
});
