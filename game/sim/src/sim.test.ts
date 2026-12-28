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
  for (const id of Object.keys(SKILLS) as SkillId[]) test(`${id}: chạy liền ba giây, từng bước trùng với bản gốc`, async () => {
    const { case: at, nq, steps, ...packed } = skills[id], trial = TRIALS.filter(({ skill }) => skill === id)[at]!, { stand } = ROBOTS.biped;
    const states = rows(packed.states, steps + 1), commands = rows(packed.commands, steps), actions = rows(packed.actions, steps), feet = rows(packed.feet, steps);
    const player = await engine.play(id, trial.boxes), { world, brain } = player;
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
      const player = await engine.play(trial.skill, trial.boxes);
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
  test('không có bục phía trước thì rơi, và máy đo biết là ngã', async () => {
    const trial = TRIALS.find(({ skill }) => skill === 'gapJump')!, player = await engine.play('gapJump', trial.boxes!.slice(0, 1));
    const { success, fell } = await runTrial(player, trial, seeded(1));
    assert.deepEqual({ success, fell }, { success: false, fell: true });
    player.dispose();
  });
});
