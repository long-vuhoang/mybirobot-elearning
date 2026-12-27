import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BLOCKS, BUILT_IN_BLOCKS } from '../packages/blockly-bridge/src/blocks.ts';
import { checkRun, LESSONS } from 'lessons';
import { SOLUTIONS } from 'lessons/solutions';
import { COMMANDS } from 'mybirobot-sdk';
import { runProgram, withSession } from './helpers.ts';

const KNOWN_BLOCKS = new Set<string>([...Object.keys(BLOCKS), ...BUILT_IN_BLOCKS]);
const usedCommands = (code: string): string[] => [...code.matchAll(/robot\.(\w+)\(/g)].map((m) => m[1]!);

test('mã bài không trùng và đủ What, Who, Why, How', () => {
  assert.equal(new Set(LESSONS.map((l) => l.id)).size, LESSONS.length);
  for (const lesson of LESSONS) for (const key of ['title', 'what', 'who', 'why', 'how'] as const) assert.ok(lesson[key].length > 3, `${lesson.id} thiếu ${key}`);
  for (const lesson of LESSONS) assert.equal(lesson.status === 'ready', lesson.play !== undefined, `${lesson.id}: status và play không khớp`);
});

for (const lesson of LESSONS) {
  const { play } = lesson;
  if (!play) continue;
  const solution = SOLUTIONS[lesson.id] ?? '';
  test(`bài ${lesson.id}: khối và lệnh đều có thật, hợp với robot`, () => {
    assert.ok(solution, 'thiếu lời giải trong solutions.ts');
    for (const block of play.blocks ?? []) assert.ok(KNOWN_BLOCKS.has(block), `không có khối "${block}"`);
    if (play.mode === 'blocks') {
      const offered = new Set((play.blocks ?? []).map((b) => (BLOCKS as Record<string, { command: string | null }>)[b]?.command));
      for (const command of usedCommands(solution)) assert.ok(offered.has(command), `lời giải cần lệnh ${command} nhưng bài không đưa khối nào cho lệnh đó`);
    }
    for (const command of usedCommands(solution)) assert.ok((COMMANDS as Record<string, { robots: readonly string[] }>)[command]?.robots.includes(play.scene.robot), `robot này không có lệnh ${command}`);
  });
  for (const seed of play.seeds ?? [0, 1, 2]) {
    test(`bài ${lesson.id}: lời giải mẫu đạt (seed ${seed})`, () => withSession(play.scene, async (session) => {
      const { report } = await runProgram(session, solution, seed);
      const result = checkRun(play.checks, { scene: play.scene, report, recording: session.recording, code: solution });
      assert.ok(result.passed, result.message);
    }));
  }
  if (play.starterCode) {
    test(`bài ${lesson.id}: code cho sẵn chưa đạt, học sinh phải sửa`, () => withSession(play.scene, async (session) => {
      const { report } = await runProgram(session, play.starterCode!);
      assert.equal(checkRun(play.checks, { scene: play.scene, report, recording: session.recording, code: play.starterCode! }).passed, false);
    }));
  }
}
