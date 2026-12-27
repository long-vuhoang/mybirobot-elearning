import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import type { RobotErrorCode, Scene } from 'mybirobot-sdk';
import { engine, runProgram, withSession } from './helpers.ts';
import type { SimSession } from 'sim-core';

const BIPED: Scene = { robot: 'biped' };
const CUBE: Scene = { robot: 'arms', objects: [{ type: 'cube', name: 'cube', x: 0.35, y: 0.12 }] };
const fails = (code: RobotErrorCode, action: () => Promise<unknown>): Promise<void> => assert.rejects(action, (e: { code?: string }) => e.code === code, code);
const hashOf = (session: SimSession): string => createHash('sha256').update(JSON.stringify(session.recording)).update(Buffer.from(session.readPoses().buffer)).digest('hex');

test('lệnh trước khi start bị từ chối, robot không nhúc nhích', () => withSession(BIPED, async (session) => {
  await fails('NOT_STARTED', () => session.execute('moveBy', { distance: 1 }));
  await fails('NOT_STARTED', () => session.execute('setVelocity', { vx: 0.5 }));
  assert.equal(session.time, 0);
}));

test('giá trị hỏng bị chặn trước khi tới robot, phiên vẫn dùng tiếp được', () => withSession(BIPED, async (session, warnings) => {
  await session.execute('start');
  for (const value of [NaN, Infinity, '1']) await fails('INVALID_VALUE', () => session.execute('moveBy', { distance: value }));
  await session.execute('setVelocity', { vx: 99 });
  assert.equal(warnings.at(-1)?.code, 'CLAMPED');
  await session.execute('wait', { seconds: 1 });
  assert.equal(session.state().fell, false);
}));

test('gọi hai lệnh cùng lúc bị báo quên await', () => withSession(BIPED, async (session) => {
  const first = session.execute('start');
  await fails('BUSY', () => session.execute('moveBy', { distance: 1 }));
  await first;
}));

test('vòng lặp đọc cảm biến mà không chờ bị dừng', () => withSession(BIPED, async (session) => {
  const { report } = await runProgram(session, 'await robot.start();\nwhile (true) await robot.getState();');
  assert.equal(report.error?.code, 'NO_PROGRESS');
}));

test('chương trình chạy quá lâu bị dừng', () => withSession({ robot: 'arms' }, async (session) => {
  const { report } = await runProgram(session, 'await robot.start();\nwhile (true) await robot.wait(60);');
  assert.equal(report.error?.code, 'TIMEOUT');
}));

test('lỗi của học sinh được chỉ đúng dòng', () => withSession(BIPED, async (session) => {
  assert.deepEqual((await runProgram(session, 'await robot.start();\n\nkhongCo();')).report.error, { code: 'STUDENT_CODE', message: 'Không có gì tên là "khongCo". Bạn có gõ sai tên không?', line: 3 });
  assert.match((await runProgram(session, 'for (')).report.error!.message, /sai cú pháp/);
}));

for (const [name, faults, falls] of [
  ['trễ 20 ms', { delayMs: 20 }, false], ['trễ 40 ms', { delayMs: 40 }, true], ['ma sát 0.2', { friction: 0.2 }, false], ['ma sát 0.1', { friction: 0.1 }, true],
  ['độ cứng 70%', { kpScale: 0.7 }, false], ['độ cứng 50%', { kpScale: 0.5 }, true], ['mô-men 50%', { torqueScale: 0.5 }, false], ['mô-men 30%', { torqueScale: 0.3 }, true],
  ['đeo 3 kg', { extraMass: 3 }, false], ['đeo 8 kg', { extraMass: 8 }, true],
] as const) {
  test(`phòng phá hoại: ${name} thì ${falls ? 'ngã' : 'vẫn đi'}`, () => withSession({ robot: 'biped', faults }, async (session) => {
    const { report } = await runProgram(session, 'await robot.start();\nawait robot.setVelocity(0.5);\nawait robot.wait(9);');
    assert.equal(report.error?.code, falls ? 'FELL' : undefined);
  }));
}

test('sau khi ngã phải reset mới chạy tiếp được', () => withSession({ robot: 'biped', faults: { delayMs: 60 } }, async (session) => {
  await runProgram(session, 'await robot.start(); await robot.moveBy(2);');
  await fails('FELL', () => session.execute('wait', { seconds: 1 }));
  await session.reset();
  assert.equal(session.report().ok, true);
}));

test('cảnh sai bị từ chối ngay lúc nạp', () => {
  const bad: Scene[] = [
    { robot: 'biped', faults: { delayMs: NaN } }, { robot: 'biped', faults: { wind: 1 } as never }, { robot: 'arms', faults: { delayMs: 1 } },
    { robot: 'arms', objects: [{ type: 'cube', name: 'cube', x: 2, y: 0 }] }, { robot: 'arms', objects: [{ type: 'cube', name: 'a"/><x', x: 0.35, y: 0 }] },
    { robot: 'arms', objects: [{ type: 'cube', name: 'a', x: 0.35, y: 0.1 }, { type: 'cube', name: 'a', x: 0.35, y: -0.1 }] },
  ];
  for (const scene of bad) assert.throws(() => engine.createSession(scene), { code: 'INVALID_VALUE' });
});

test('tay: điểm ngoài tầm, vật lạ, sai số tay đều báo rõ và tay không động', () => withSession(CUBE, async (session) => {
  await session.execute('start');
  const before = session.time;
  await fails('UNREACHABLE', () => session.execute('moveGripper', { arm: 'left', x: 0.6, y: -0.4, z: 0.02 }));
  await fails('UNKNOWN_OBJECT', () => session.execute('moveGripperTo', { arm: 'left', object: 'banh' }));
  await fails('INVALID_VALUE', () => session.execute('moveGripperTo', { arm: 'both', object: 'cube' }));
  assert.equal(session.time, before);
}));

test('tay: kẹp trúng vật báo holding, kẹp hụt thì không', () => withSession(CUBE, async (session) => {
  await session.execute('start');
  assert.equal((await session.execute('closeGripper', { arm: 'right' }) as { holding: boolean }).holding, false);
  await session.execute('moveGripperTo', { arm: 'left', object: 'cube' });
  assert.equal((await session.execute('closeGripper', { arm: 'left' }) as { holding: boolean }).holding, true);
}));

test('tay: bị thân chặn lại chứ không xuyên qua', () => withSession({ robot: 'arms' }, async (session) => {
  await session.execute('start');
  const asked = { left_shoulder_pitch: 0, left_shoulder_roll: 0.3, left_shoulder_yaw: -1.57, left_elbow: -2.2, left_wrist_pitch: 0, left_wrist_roll: 0, left_wrist_yaw: 0 };
  await session.execute('setPose', { pose: asked });
  await session.execute('wait', { seconds: 1 });
  const { joints } = session.state();
  const blockedBy = Math.max(...Object.entries(asked).map(([joint, angle]) => Math.abs(joints[joint]! - angle)));
  assert.ok(blockedBy > 0.08, `khớp chỉ lệch ${blockedBy} rad`);
}));

test('cảnh robot tay có bàn, cột đỡ và vỏ robot thật', () => withSession(CUBE, async (session) => {
  const count = (type: string): number => session.shapes.filter((shape) => shape.type === type).length;
  assert.ok(count('mesh') >= 27, `${count('mesh')} lưới`);
  assert.equal(count('box'), 1 + 4 + 3 + 1);
  for (const { mesh } of session.shapes) if (mesh) assert.ok(mesh.indices.every((index) => index < mesh.vertices.length / 3));
}));

test('tay: nhặt được cube ở khắp vùng làm việc', async () => {
  for (const x of [0.32, 0.36, 0.4]) for (const y of [-0.28, -0.14, -0.03, 0.03, 0.14, 0.28]) {
    await withSession({ robot: 'arms', objects: [{ type: 'cube', name: 'cube', x, y }] }, async (session) => {
      const arm = y > 0 ? 'left' : 'right';
      const { report } = await runProgram(session, `await robot.start(); await robot.moveGripperTo("${arm}", "cube"); await robot.closeGripper("${arm}"); await robot.moveGripperBy("${arm}", 0, 0, 0.1);`);
      assert.ok(report.ok && report.objects['cube']!.z > 0.1, `cube ở ${x}, ${y}: ${report.error?.message ?? report.objects['cube']!.z}`);
    });
  }
});

const REPLAYS: Record<string, { scene: Scene; code: string }> = {
  biped: { scene: { robot: 'biped', faults: { sensorNoise: 1 } }, code: 'await robot.start(); await robot.moveBy(0.6); await robot.turnBy(deg(-90)); await robot.setVelocity(0.4, 0.2); await robot.wait(2);' },
  arms: { scene: CUBE, code: 'await robot.start(); await robot.wave("right"); await robot.moveGripperTo("left", "cube"); await robot.closeGripper("left"); await robot.moveGripperBy("left", 0, 0, 0.1);' },
};
const GOLDEN = new URL('./golden.json', import.meta.url);

for (const [name, { scene, code }] of Object.entries(REPLAYS)) {
  test(`${name}: cùng seed cho hash giống hệt, qua reset liên tiếp và qua phiên khác`, async () => {
    const hashes = await withSession(scene, async (session) => {
      await runProgram(session, 'await robot.start(); await robot.wait(1);', 99);
      for (let i = 0; i < 3; i++) await session.reset(i);
      await runProgram(session, code, 5);
      const afterResets = hashOf(session);
      await runProgram(session, code, 6);
      return { afterResets, otherSeed: hashOf(session) };
    });
    const fresh = await withSession(scene, async (session) => { await runProgram(session, code, 5); return hashOf(session); });
    assert.equal(hashes.afterResets, fresh);
    assert.notEqual(hashes.otherSeed, fresh);
  });

  test(`${name}: quỹ đạo khớp bản ghi chuẩn trong golden.json`, () => withSession(scene, async (session) => {
    await runProgram(session, code, 5);
    const poses = [...session.readPoses()].map((v) => Math.round(v * 1e5) / 1e5);
    const golden = JSON.parse(readFileSync(GOLDEN, 'utf8')) as Record<string, { time: number; poses: number[] }>;
    if (process.env['UPDATE_GOLDEN']) { golden[name] = { time: session.time, poses }; writeFileSync(GOLDEN, JSON.stringify(golden)); return; }
    assert.ok(Math.abs(golden[name]!.time - session.time) < 1e-6);
    poses.forEach((value, i) => assert.ok(Math.abs(value - golden[name]!.poses[i]!) < 2e-3, `số thứ ${i}: ${value} khác ${golden[name]!.poses[i]}`));
  }));
}

test('hai phiên chạy xen kẽ không ảnh hưởng nhau', async () => {
  const { scene, code } = REPLAYS['biped']!;
  const alone = await withSession(scene, async (s) => { await runProgram(s, code, 5); return hashOf(s); });
  await withSession(scene, (a) => withSession(scene, async (b) => {
    await Promise.all([runProgram(a, code, 5), runProgram(b, code, 8)]);
    assert.equal(hashOf(a), alone);
  }));
});

test('nạp, chạy, đổi lệnh, reset, dispose 40 lần: bộ nhớ WASM không tăng', async () => {
  const cycle = (scene: Scene): Promise<number> => withSession(scene, async (session) => {
    await session.execute('start');
    await session.execute(scene.robot === 'arms' ? 'closeGripper' : 'stop', { arm: 'both' });
    await session.reset(1);
    return session.memoryBytes;
  });
  for (let i = 0; i < 10; i++) { await cycle(BIPED); await cycle(CUBE); }
  const settled = await cycle(CUBE);
  for (let i = 0; i < 40; i++) { await cycle(BIPED); await cycle(CUBE); }
  assert.equal(await cycle(CUBE), settled);
});

test('dispose hai lần không lỗi, dùng sau dispose bị từ chối', async () => {
  const session = engine.createSession(BIPED);
  await session.dispose();
  await session.dispose();
  await fails('NOT_READY', () => session.execute('start'));
});
