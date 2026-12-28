/** Đọc bản phát lại của gói policy: hình robot và các khung hình đã ghi sẵn. Không có mô phỏng nào chạy trên máy học sinh. */
import type { PoseFrame, Shape } from 'mybirobot-sdk';

const NUMBERS_PER_POSE = 7;
type StoredShape = Omit<Shape, 'mesh'> & { mesh?: { vertices: string; indices: string } };

const bytesOf = (base64: string): ArrayBuffer => Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0)).buffer;
export const shapesFrom = (stored: unknown): Shape[] => (stored as StoredShape[]).map(({ mesh, ...shape }) => (mesh ? { ...shape, mesh: { vertices: new Float32Array(bytesOf(mesh.vertices)), indices: new Uint32Array(bytesOf(mesh.indices)) } } : shape));

export function framesFrom(data: ArrayBuffer, shapes: number, hz: number): PoseFrame[] {
  const all = new Float32Array(data), size = shapes * NUMBERS_PER_POSE;
  if (!all.length || all.length % size) throw new Error('Bản phát lại không khớp với hình robot');
  return Array.from({ length: all.length / size }, (_, i) => ({ time: i / hz, poses: all.subarray(i * size, (i + 1) * size) }));
}
