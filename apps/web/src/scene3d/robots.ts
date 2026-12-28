/** Đọc tệp robot do apps/web/tests/robot-files.ts đóng gói: các lưới, tên bộ phận, và một động tác mẫu. Không cần SDK hay mô phỏng. */
import type { RobotName } from 'contracts';

const NUMBERS_PER_POSE = 7;
interface Header { source: number; hz: number; frames: number; poses: number; meshes: { part: string; dark: boolean; body: string; offset: number[]; low: number[]; step: number[]; vertices: [at: number, count: number]; indices: [at: number, count: number] }[] }
export interface RobotMesh { part: string; /** Động cơ, tô tối hơn phần vỏ khi chưa trang trí. */ dark: boolean; /** Thân mang lưới này trong mô phỏng, và chỗ của lưới trên thân đó: x y z qw qx qy qz. */ body: string; offset: readonly number[]; vertices: Float32Array; indices: Uint16Array }
export interface RobotModel { /** Dấu của mô hình trong SDK lúc đóng gói. */ source: number; meshes: RobotMesh[]; hz: number; /** Khung đầu tiên là tư thế đứng yên. Mỗi lưới bảy số: x y z qw qx qy qz. */ frames: Float32Array[] }

export function readModel(file: ArrayBuffer): RobotModel {
  const length = new DataView(file).getUint32(0, true), from = 4 + length, { source, hz, frames, poses, meshes } = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, length))) as Header, size = meshes.length * NUMBERS_PER_POSE;
  return {
    source, hz,
    meshes: meshes.map(({ part, dark, body, offset, low, step, vertices: [at, count], indices: [first, total] }) => ({ part, dark, body, offset, vertices: Float32Array.from(new Uint16Array(file, from + at, count), (v, k) => low[k % 3]! + v * step[k % 3]!), indices: new Uint16Array(file, from + first, total) })),
    frames: Array.from({ length: frames }, (_, i) => new Float32Array(file, from + poses + i * size * 4, size)),
  };
}

const FILES = { biped: new URL('./robots/biped.bin', import.meta.url).href, arms: new URL('./robots/arms.bin', import.meta.url).href } satisfies Record<RobotName, string>;
export async function loadModel(name: RobotName): Promise<RobotModel> {
  const response = await fetch(FILES[name]);
  // Tệp thiếu thì máy chủ tĩnh trả về trang chính với mã 200.
  if (!response.ok || response.headers.get('content-type')?.includes('html')) throw new Error(`Không tải được robot ${name}`);
  return readModel(await response.arrayBuffer());
}
