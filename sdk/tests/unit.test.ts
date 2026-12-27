import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BLOCKS, type BlockSpec } from '../packages/blockly-bridge/src/blocks.ts';
import { cm, COMMANDS, createRobotApi, deg, JOINT_LIMITS, RobotError, toDegrees, validateCommand, wrapAngle, type RobotErrorCode } from 'mybirobot-sdk';
import { crc32, parsePolicyConfig, pdTorque } from 'sim-core';
import { solveLinear } from '../packages/sim-core/src/arms/kinematics.ts';
import { writeQuaternion } from '../packages/sim-core/src/geometry.ts';
import { PoseBuffer } from 'viewer-adapter';

const near = (a: number, b: number, tolerance = 1e-6): void => assert.ok(Math.abs(a - b) < tolerance, `${a} khác ${b}`);
const throwsCode = (code: RobotErrorCode, run: () => unknown): void => { assert.throws(run, (e) => e instanceof RobotError && e.code === code, code); };

test('đổi đơn vị và góc', () => {
  near(deg(180), Math.PI);
  near(toDegrees(deg(37)), 37);
  near(cm(50), 0.5);
  near(wrapAngle(deg(270)), deg(-90));
});

test('kiểm tra lệnh: giá trị hợp lệ đi qua nguyên vẹn, có giá trị mặc định', () => {
  assert.deepEqual(validateCommand('biped', 'setVelocity', { vx: 0.3 }), { command: { name: 'setVelocity', args: { vx: 0.3, wz: 0, vy: 0 } }, warnings: [] });
});

test('kiểm tra lệnh: NaN, Infinity, sai kiểu, thiếu tham số đều bị từ chối', () => {
  for (const value of [NaN, Infinity, -Infinity, '5', null, undefined, {}, [1]]) throwsCode('INVALID_VALUE', () => validateCommand('biped', 'moveBy', { distance: value }));
  throwsCode('INVALID_VALUE', () => validateCommand('arms', 'closeGripper', { arm: 'giữa' }));
  throwsCode('INVALID_VALUE', () => validateCommand('arms', 'setPose', { pose: [1, 2] }));
});

test('kiểm tra lệnh: vượt giới hạn thì kẹp lại kèm cảnh báo, hoặc từ chối, đúng như COMMANDS ghi', () => {
  const fast = validateCommand('biped', 'setVelocity', { vx: 9, wz: -9 });
  assert.deepEqual([fast.command.args['vx'], fast.command.args['wz'], fast.warnings.length], [0.5, -0.5, 2]);
  throwsCode('INVALID_VALUE', () => validateCommand('biped', 'moveBy', { distance: 50 }));
});

test('góc khớp: kẹp đúng biên ở mọi khớp, tên khớp lạ bị từ chối', () => {
  for (const robot of ['biped', 'arms'] as const) for (const [joint, [min, max]] of Object.entries(JOINT_LIMITS[robot])) {
    for (const [asked, expected] of [[-99, min], [99, max]] as const) {
      const { command, warnings } = validateCommand(robot, 'setJoint', { joint, angle: asked });
      assert.equal(command.args['angle'], expected);
      assert.equal(warnings.length, 1);
    }
  }
  throwsCode('INVALID_VALUE', () => validateCommand('arms', 'setJoint', { joint: 'left_knee', angle: 0 }));
  throwsCode('INVALID_VALUE', () => validateCommand('arms', 'setJoint', { joint: 'constructor', angle: 0 }));
});

test('lệnh lạ hoặc nhầm robot bị từ chối', () => {
  throwsCode('UNKNOWN_COMMAND', () => validateCommand('biped', 'fly', {}));
  throwsCode('UNKNOWN_COMMAND', () => validateCommand('biped', 'toString', {}));
  throwsCode('WRONG_ROBOT', () => validateCommand('biped', 'closeGripper', { arm: 'left' }));
  throwsCode('WRONG_ROBOT', () => validateCommand('arms', 'moveBy', { distance: 1 }));
});

test('RobotApi có đúng một hàm cho mỗi lệnh trong COMMANDS', () => {
  assert.deepEqual(Object.keys(createRobotApi(async () => null)).sort(), Object.keys(COMMANDS).sort());
});

test('mỗi khối sinh ra đúng lệnh SDK mà nó khai báo', async () => {
  for (const [name, spec] of Object.entries<BlockSpec>(BLOCKS)) {
    for (const input of spec.inputs) for (const option of input.type === 'field_dropdown' ? input.options.map(([, value]) => value) : ['cube']) {
      const code = spec.code({
        field: (field) => (field === input.name ? option : spec.inputs.find((i) => i.name === field && i.type === 'field_dropdown' ? true : false)?.type === 'field_dropdown' ? (spec.inputs.find((i) => i.name === field) as { options: [string, string][] }).options[0]![1] : 'cube'),
        value: (field) => String(spec.defaults?.[field] ?? 0),
      });
      const sent: string[] = [];
      const robot = createRobotApi(async (command, args) => {
        sent.push(command);
        const kind = name.startsWith('arm_') ? 'arms' : 'biped';
        assert.doesNotThrow(() => validateCommand(kind, command, args), `${name}: ${code}`);
        return { distance: 1, bearing: 0, tilt: 0, position: { x: 0, y: 0, z: 0 }, velocity: { vx: 0 }, x: 0, y: 0, z: 0 };
      });
      await new Function('robot', 'cm', 'deg', 'toDegrees', 'log', `return (async () => { ${code} })()`)(robot, cm, deg, toDegrees, () => undefined);
      assert.deepEqual(sent, spec.command ? [spec.command] : [], `${name}: ${code}`);
    }
  }
});

test('PD kéo về đích và không vượt giới hạn mô-men', () => {
  assert.equal(pdTorque(1, 0, 0, 10, 1), 10);
  assert.equal(pdTorque(0, 0, 2, 10, 1), -2);
  assert.equal(pdTorque(1, 0, 0, 100, 1, 14), 14);
});

test('giải hệ tuyến tính và đổi ma trận xoay sang quaternion', () => {
  const x = solveLinear([[4, 1], [1, 3]], [1, 2]);
  near(x[0]!, 1 / 11); near(x[1]!, 7 / 11);
  for (const [matrix, expected] of [[[1, 0, 0, 0, 1, 0, 0, 0, 1], [1, 0, 0, 0]], [[1, 0, 0, 0, -1, 0, 0, 0, -1], [0, 1, 0, 0]], [[0, -1, 0, 1, 0, 0, 0, 0, 1], [Math.SQRT1_2, 0, 0, Math.SQRT1_2]]] as const) {
    const q = [0, 0, 0, 0];
    writeQuaternion(q, 0, matrix, 0);
    q.forEach((v, i) => near(v, expected[i]!));
  }
});

test('policy: cấu hình sai được báo đúng tên mục', () => {
  const read = () => JSON.parse(readFileSync(new URL('../packages/sim-core/assets/walk_policy.json', import.meta.url), 'utf8'));
  assert.equal(parsePolicyConfig(read()).policyHz, 50);
  const cases: [RegExp, (c: any) => void][] = [[/"kp"/, (c) => c.kp.pop()], [/"joints"/, (c) => { c.joints[0] = c.joints[1]; }], [/cộng lại là 38/, (c) => c.observation.terms.pop()], [/"policyHz"/, (c) => { c.policyHz = 60; }]];
  for (const [message, breakIt] of cases) { const config = read(); breakIt(config); assert.throws(() => parsePolicyConfig(config), message); }
  assert.equal(crc32(new TextEncoder().encode('123456789')), 'cbf43926');
});

test('PoseBuffer nội suy giữa hai khung hình và giữ quaternion chuẩn', () => {
  const buffer = new PoseBuffer();
  assert.equal(buffer.sample(0), null);
  buffer.push({ time: 0, poses: Float32Array.of(0, 0, 0, 1, 0, 0, 0) }, 100);
  buffer.push({ time: 0.02, poses: Float32Array.of(1, 0, 0, 0, 0, 0, 1) }, 120);
  const middle = buffer.sample(130)!;
  near(middle[0]!, 0.5);
  near(Math.hypot(middle[3]!, middle[4]!, middle[5]!, middle[6]!), 1, 1e-5);
  near(buffer.sample(999)![0]!, 1);
  buffer.push({ time: 0, poses: Float32Array.of(5, 0, 0, 1, 0, 0, 0) }, 1000);
  near(buffer.sample(1001)![0]!, 5);
});
