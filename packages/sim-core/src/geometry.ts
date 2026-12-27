import type { MjData, MjModel } from '@mujoco/mujoco';
import type { MeshData, Shape, ShapeType } from 'mybirobot-sdk';

const TYPES: Record<number, ShapeType> = { 0: 'plane', 2: 'sphere', 3: 'capsule', 5: 'cylinder', 6: 'box', 7: 'mesh' };
export const NUMBERS_PER_POSE = 7;

/** Các hình nhìn thấy được trong mô hình. Gọi một lần sau khi nạp cảnh. */
export class GeometryReader {
  readonly shapes: Shape[] = [];
  #geoms: number[] = [];

  constructor(model: MjModel) {
    const { geom_type: type, geom_size: size, geom_rgba: rgba } = model;
    for (let g = 0; g < model.ngeom; g++) {
      const kind = TYPES[type[g]];
      if (!kind || rgba[g * 4 + 3] === 0) continue;
      this.#geoms.push(g);
      this.shapes.push({
        type: kind,
        size: [size[g * 3], size[g * 3 + 1], size[g * 3 + 2]],
        color: [rgba[g * 4], rgba[g * 4 + 1], rgba[g * 4 + 2], rgba[g * 4 + 3]],
        ...(kind === 'mesh' ? { mesh: readMesh(model, model.geom_dataid[g]) } : {}),
      });
    }
  }

  readPoses(data: MjData): Float32Array {
    const { geom_xpos: position, geom_xmat: matrix } = data;
    const out = new Float32Array(this.#geoms.length * NUMBERS_PER_POSE);
    this.#geoms.forEach((g, i) => {
      const at = i * NUMBERS_PER_POSE;
      out[at] = position[g * 3];
      out[at + 1] = position[g * 3 + 1];
      out[at + 2] = position[g * 3 + 2];
      writeQuaternion(out, at + 3, matrix, g * 9);
    });
    return out;
  }
}

/** Chép lưới ra khỏi bộ nhớ WASM. MuJoCo đã dời lưới về trọng tâm, khớp với vị trí hình mà nó báo. */
function readMesh(model: MjModel, id: number): MeshData {
  const firstVertex = model.mesh_vertadr[id] * 3;
  const firstFace = model.mesh_faceadr[id] * 3;
  return {
    vertices: Float32Array.from(model.mesh_vert.subarray(firstVertex, firstVertex + model.mesh_vertnum[id] * 3) as Float32Array),
    indices: Uint32Array.from(model.mesh_face.subarray(firstFace, firstFace + model.mesh_facenum[id] * 3) as Int32Array),
  };
}

/** Ma trận xoay (theo hàng) sang quaternion w x y z. */
export function writeQuaternion(out: Float32Array | number[], at: number, m: ArrayLike<number>, k: number): void {
  const [a, b, c, d, e, f, g, h, i] = [m[k]!, m[k + 1]!, m[k + 2]!, m[k + 3]!, m[k + 4]!, m[k + 5]!, m[k + 6]!, m[k + 7]!, m[k + 8]!];
  const candidates = [1 + a + e + i, 1 + a - e - i, 1 - a + e - i, 1 - a - e + i];
  const largest = candidates.indexOf(Math.max(...candidates));
  const s = 0.5 / Math.sqrt(candidates[largest]!);
  const q = [
    [candidates[0]! * s, (h - f) * s, (c - g) * s, (d - b) * s],
    [(h - f) * s, candidates[1]! * s, (b + d) * s, (c + g) * s],
    [(c - g) * s, (b + d) * s, candidates[2]! * s, (f + h) * s],
    [(d - b) * s, (c + g) * s, (f + h) * s, candidates[3]! * s],
  ][largest]!;
  q.forEach((value, n) => { out[at + n] = value; });
}
