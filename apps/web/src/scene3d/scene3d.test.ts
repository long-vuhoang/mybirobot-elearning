import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { crc32 } from 'node:zlib';
import { ROBOT_LIMITS, type RobotLook, robotLookSchema } from 'contracts';
import { WARDROBE } from './dress.ts';
import { BARE, farEnough, toggleWear, toNumbers, touchesOf, withSticker, withStrokes } from './look.ts';
import { paintAll, PAINTS, PRESETS } from './palette.ts';
import { readModel, type RobotModel } from './robots.ts';
import { STICKERS } from './stickers.ts';

const file = (path: string): Buffer => readFileSync(new URL(path, import.meta.url));
const model = (name: string): RobotModel => readModel(new Uint8Array(file(`./robots/${name}.bin`)).buffer);

for (const name of ['biped', 'arms'] as const) test(`tệp robot ${name}: đọc được, mọi khung hình hợp lệ, và đúng mô hình đang có trong SDK`, () => {
  const { source, meshes, frames, hz } = model(name);
  assert.equal(source, crc32(file(`../../../../packages/sim-core/assets/${name}.xml`)), 'mô hình trong SDK đã đổi, chạy lại apps/web/tests/robot-files.ts');
  assert.equal(meshes[0]!.part, 'base', 'thân phải là khối đầu tiên');
  for (const { part, vertices, indices } of meshes) {
    assert.ok(vertices.length % 3 === 0 && indices.length % 3 === 0 && indices.length > 300, part);
    assert.ok(vertices.every((v) => Math.abs(v) < 1) && indices.reduce((most, i) => Math.max(most, i), 0) < vertices.length / 3, part);
  }
  assert.ok(frames.length / hz > 4 && frames.length / hz < 12, `động tác dài ${frames.length / hz} giây`);
  for (const frame of frames) for (let k = 0; k < frame.length; k += 7) assert.ok(Math.abs(Math.hypot(...frame.subarray(k + 3, k + 7)) - 1) < 1e-3);
});

for (const name of ['biped', 'arms'] as const) test(`robot ${name}: các lưới gắn cùng một thân thì lúc nào cũng cho ra cùng một chỗ của thân đó`, () => {
  type Pose = [number, number, number, number, number, number, number];
  const spin = ([, , , w, x, y, z]: Pose, [a, b, c]: number[]): number[] => { const [p, q, r] = [2 * (y * c! - z * b!), 2 * (z * a! - x * c!), 2 * (x * b! - y * a!)]; return [a! + w * p + y * r - z * q, b! + w * q + z * p - x * r, c! + w * r + x * q - y * p]; };
  const { meshes, frames } = model(name), seen = new Map<string, number>();
  for (const frame of [frames[0]!, frames[40]!, frames.at(-1)!]) {
    const bodies = new Map<string, number[]>();
    meshes.forEach(({ body, offset }, i) => {
      const [x, y, z, w, a, b, c] = [...frame.subarray(i * 7, i * 7 + 7)] as Pose, [p, q, r, ow, oa, ob, oc] = offset as Pose;
      // Hướng của thân = hướng của lưới × nghịch đảo hướng của lưới trên thân.
      const turn = [w * ow + a * oa + b * ob + c * oc, -w * oa + a * ow - b * oc + c * ob, -w * ob + a * oc + b * ow - c * oa, -w * oc - a * ob + b * oa + c * ow] as const, moved = spin([0, 0, 0, ...turn], [p, q, r]), place = [x - moved[0]!, y - moved[1]!, z - moved[2]!], old = bodies.get(body);
      if (old) { seen.set(body, (seen.get(body) ?? 1) + 1); assert.ok(place.every((v, k) => Math.abs(v - old[k]!) < 1e-4), `${body}: ${place} khác ${old}`); }
      bodies.set(body, place);
    });
  }
  assert.ok(seen.size >= 3, 'phải có vài thân mang từ hai lưới, nếu không thì chẳng so được gì');
});

const at = (x: number) => ({ at: [x, 0.12345, -0.5] as [number, number, number], normal: [0, 0.6, -0.8] as [number, number, number] });
test('điểm cọ cất gọn rồi đọc lại lệch không quá nửa phần mười mm', () => {
  const [back] = touchesOf({ part: 'base', color: null, size: 0.01, path: toNumbers(at(0.01237)) });
  assert.ok(back!.at.every((v, i) => Math.abs(v - at(0.01237).at[i]!) <= 0.00005 + 1e-9));
  assert.deepEqual(back!.normal, [0, 0.6, -0.8]);
  assert.deepEqual([farEnough([0, 0, 0], [0.001, 0, 0]), farEnough([0, 0, 0], [0.002, 0, 0])], [false, true]);
});
test('đầy tới đúng giới hạn thì máy chủ vẫn nhận, thêm một nét nữa thì web từ chối trước', () => {
  const line = (points: number) => ({ part: 'left_wrist_motor', color: '#E5383B', size: 0.026, path: Array.from({ length: points }, (_, i) => toNumbers(at(-0.9 + i * 0.0001))).flat() });
  const full = withStrokes(BARE, [line(ROBOT_LIMITS.points - 1), line(1)])!, sticker = { kind: 'star', part: 'base', at: [0.1, 0.2, -0.3] as [number, number, number], normal: [0, 0, 1] as [number, number, number], size: 0.12, spin: -0.2 };
  assert.equal(withStrokes(full, [line(1)]), null);
  assert.equal(withStrokes(BARE, Array.from({ length: ROBOT_LIMITS.strokes + 1 }, () => line(1))), null);
  let look: RobotLook = full;
  for (let i = 0; i < ROBOT_LIMITS.stickers; i++) look = withSticker(look, sticker)!;
  assert.equal(withSticker(look, sticker), null);
  assert.equal(robotLookSchema.safeParse(look).success, true);
  assert.ok(JSON.stringify(look).length < 200_000, `${JSON.stringify(look).length} byte`);
});
test('bấm món đang đeo thì cởi, bấm món khác cùng chỗ thì thay, chỗ khác thì đeo thêm', () => {
  const santa = toggleWear(BARE, 'hat', 'santa');
  assert.deepEqual([santa.wear, toggleWear(santa, 'hat', 'santa').wear, toggleWear(santa, 'hat', 'party').wear, toggleWear(santa, 'beard', 'santa').wear], [{ hat: 'santa' }, {}, { hat: 'party' }, { hat: 'santa', beard: 'santa' }]);
});
test('màu, phối sẵn, sticker và phụ kiện đều đúng khuôn máy chủ nhận; mỗi loại phụ kiện 3 tới 5 món, món nào cũng có hình nhỏ', () => {
  for (const name of ['biped', 'arms']) for (const { colors } of PRESETS) {
    const parts = [...new Set(model(name).meshes.map(({ part }) => part))], look = { ...BARE, colors: paintAll(parts, colors), wear: Object.fromEntries(Object.entries(WARDROBE).map(([slot, kinds]) => [slot, kinds[0]!])) };
    assert.equal(robotLookSchema.safeParse(look).success, true);
    assert.ok(new Set(Object.values(look.colors)).size >= 3);
  }
  assert.equal(new Set(PAINTS.map(({ color }) => color)).size, 16);
  assert.ok(STICKERS.length >= 3 && STICKERS.length <= 5);
  for (const [slot, kinds] of Object.entries(WARDROBE)) { assert.ok(kinds.length >= 3 && kinds.length <= 5, slot); for (const kind of kinds) assert.ok(existsSync(new URL(`../screens/robot/wear/${slot}-${kind}.webp`, import.meta.url)), `${slot}-${kind}: chạy apps/web/tests/wear-pictures.ts`); }
});
