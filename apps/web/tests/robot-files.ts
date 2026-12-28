/** Đóng gói hình và động tác mẫu của hai robot cho màn Robot của em, để màn đó không phải tải SDK và mô phỏng.
 *  Chạy lại khi mô hình robot trong SDK đổi: node apps/web/tests/robot-files.ts. Ra tệp ở apps/web/src/scene3d/robots, cách đọc ở robots.ts cạnh đó. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { crc32 } from 'node:zlib';
import { runStudentProgram, type Scene } from 'mybirobot-sdk';
import { loadNodeEngine } from 'sim-core/node';

const OUT = join(import.meta.dirname, '../src/scene3d/robots'), ASSETS = join(import.meta.dirname, '../../../packages/sim-core/assets'), HZ = 25, STEPS = 65_535;
const sides = (parts: string[]): string[] => ['left', 'right'].flatMap((side) => parts.map((part) => `${side}_${part}`));
/** parts: tên bộ phận theo thứ tự lưới trong mô hình, vài lưới nhỏ gộp chung một tên. rest: khung hình robot đứng yên, cũng là lúc bắt đầu động tác. */
const ROBOTS: Record<string, { scene: Scene; program: string; rest: number; parts: string[] }> = {
  biped: { scene: { robot: 'biped' }, program: 'await robot.start(); await robot.setVelocity(0.4, 0); await robot.wait(5); await robot.stop();', rest: 105, parts: ['base', 'battery', ...sides(['hip_pitch', 'motor', 'hip_roll', 'hip_yaw', 'knee', 'ankle'])] },
  arms: { scene: { robot: 'arms', objects: [] }, program: "await robot.start(); await robot.wave('both');", rest: 40, parts: ['base', ...sides(['hip_pitch', 'motor', 'hip_roll', 'hip_yaw', 'knee', 'wrist', 'wrist_motor', 'wrist', 'wrist_motor', 'hand', 'hand', 'fingers', 'fingers'])] },
};

const engine = await loadNodeEngine();
for (const [name, { scene, program, rest, parts }] of Object.entries(ROBOTS)) {
  const frames: Float32Array[] = [];
  let tick = 0;
  const session = engine.createSession(scene, { onTick: () => { if (tick++ % (50 / HZ) === 0) frames.push(session.readPoses().slice()); } });
  await runStudentProgram(program, (command, args) => session.execute(command, args), () => undefined);
  const meshes = session.shapes.flatMap((shape, at) => (shape.mesh ? [{ at, mesh: shape.mesh, dark: shape.color[0] < 0.5 }] : []));
  if (meshes.length !== parts.length) throw new Error(`${name}: mô hình có ${meshes.length} lưới, bảng tên có ${parts.length}. Sửa parts.`);
  const chunks: Buffer[] = [];
  let size = 0;
  const add = (data: Uint16Array | Float32Array): number => { const at = size, bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength), pad = (4 - (bytes.length % 4)) % 4; chunks.push(bytes, Buffer.alloc(pad)); size += bytes.length + pad; return at; };
  const header = {
    source: crc32(readFileSync(join(ASSETS, `${name}.xml`))), hz: HZ, frames: frames.length - rest, poses: 0,
    meshes: meshes.map(({ mesh: { vertices, indices }, dark }, i) => {
      // Tọa độ làm tròn theo 65535 bậc của khối bao, sai vài phần nghìn mm. Nhỏ bằng nửa số thực 32 bit.
      const low = [0, 1, 2].map((k) => { let least = Infinity; for (let v = k; v < vertices.length; v += 3) least = Math.min(least, vertices[v]!); return least; }), step = [0, 1, 2].map((k) => { let most = -Infinity; for (let v = k; v < vertices.length; v += 3) most = Math.max(most, vertices[v]!); return (most - low[k]!) / STEPS; });
      return { part: parts[i]!, dark, low, step, vertices: [add(Uint16Array.from(vertices, (v, k) => Math.round((v - low[k % 3]!) / step[k % 3]!))), vertices.length], indices: [add(Uint16Array.from(indices)), indices.length] };
    }),
  };
  header.poses = add(Float32Array.from(frames.slice(rest).flatMap((frame) => meshes.flatMap(({ at }) => [...frame.subarray(at * 7, at * 7 + 7)]))));
  const text = Buffer.from(JSON.stringify(header)), padded = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, ' ')]), length = Buffer.alloc(4);
  length.writeUInt32LE(padded.length);
  const file = Buffer.concat([length, padded, ...chunks]);
  writeFileSync(join(OUT, `${name}.bin`), file);
  console.log(`${name}: ${meshes.length} lưới, ${header.frames} khung hình, ${Math.round(file.length / 1024)} KB`);
  await session.dispose();
}
process.exit(0);
