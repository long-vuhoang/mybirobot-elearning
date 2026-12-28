/** Cọ vẽ lên lưới không có sẵn tọa độ ảnh. Mỗi tam giác được chiếu theo hướng nó nhìn ra, trong sáu hướng, mỗi hướng một ô của ảnh. Nhờ vậy không phải dựng lại mô hình, và đổi robot khác vẫn vẽ được. */
import * as THREE from 'three';
import type { Touch, Triple } from './look.ts';

const TILE = 512, PAD = 6, COLUMNS = 3, ROWS = 2;
/** Hai trục nằm trong mặt phẳng của ô, theo trục mà ô đó nhìn: x, y, z. */
const ACROSS = [[1, 2], [0, 2], [0, 1]] as const;
/** Mặt nghiêng quá so với hướng của ô thì cọ không tô vào ô đó. */
const LEAST_FACING = 0.12;

export class Paint {
  readonly #low: Triple;
  readonly #scale: number;
  #canvas: HTMLCanvasElement | null = null;
  #texture: THREE.CanvasTexture | null = null;

  /** Ghi tọa độ ảnh vào lưới. Lưới phải không dùng chung đỉnh giữa các tam giác. */
  constructor(geometry: THREE.BufferGeometry) {
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!, position = geometry.getAttribute('position'), uv = new Float32Array(position.count * 2), corners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] as const, side = new THREE.Vector3(), normal = new THREE.Vector3();
    this.#low = min.toArray() as Triple;
    this.#scale = (TILE - 2 * PAD) / Math.max(max.x - min.x, max.y - min.y, max.z - min.z);
    for (let i = 0; i < position.count; i += 3) {
      corners.forEach((corner, k) => { corner.fromBufferAttribute(position, i + k); });
      normal.subVectors(corners[1], corners[0]).cross(side.subVectors(corners[2], corners[0]));
      const sizes = normal.toArray().map(Math.abs), axis = sizes.indexOf(Math.max(...sizes)), tile = axis * 2 + (normal.getComponent(axis) < 0 ? 1 : 0);
      corners.forEach((corner, k) => { const [x, y] = this.#spot(corner.toArray() as Triple, tile); uv[(i + k) * 2] = x / (COLUMNS * TILE); uv[(i + k) * 2 + 1] = 1 - y / (ROWS * TILE); });
    }
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }

  get texture(): THREE.CanvasTexture | null { return this.#texture; }

  /** Phủ lại từ đầu bằng màu của bộ phận. Ảnh chỉ được tạo khi bộ phận này có nét vẽ. */
  fill(color: string): void {
    this.#canvas ??= Object.assign(document.createElement('canvas'), { width: COLUMNS * TILE, height: ROWS * TILE });
    if (!this.#texture) { this.#texture = new THREE.CanvasTexture(this.#canvas); this.#texture.colorSpace = THREE.SRGBColorSpace; this.#texture.anisotropy = 4; }
    const pen = this.#canvas.getContext('2d')!;
    pen.fillStyle = color;
    pen.fillRect(0, 0, COLUMNS * TILE, ROWS * TILE);
    this.#texture.needsUpdate = true;
  }

  /** Một đoạn cọ. Mặt cong thì tô vào mọi ô mà nó nhìn tới, để nét không đứt ở chỗ đổi hướng. */
  line(from: Triple, { at, normal }: Touch, size: number, color: string): void {
    const pen = this.#canvas!.getContext('2d')!;
    Object.assign(pen, { strokeStyle: color, lineCap: 'round', lineWidth: size * this.#scale });
    for (let tile = 0; tile < COLUMNS * ROWS; tile++) {
      if (normal[tile >> 1]! * (tile % 2 ? -1 : 1) < LEAST_FACING) continue;
      const [x0, y0] = this.#spot(from, tile), [x1, y1] = this.#spot(at, tile);
      pen.save();
      pen.beginPath();
      pen.rect((tile % COLUMNS) * TILE, Math.floor(tile / COLUMNS) * TILE, TILE, TILE);
      pen.clip();
      pen.beginPath();
      pen.moveTo(x0, y0);
      // Chấm một cái không kéo thì hai đầu trùng nhau, và trình duyệt không vẽ gì. Lệch một chút là ra chấm tròn.
      pen.lineTo(x1 + 0.01, y1);
      pen.stroke();
      pen.restore();
    }
    this.#texture!.needsUpdate = true;
  }

  dispose(): void { this.#texture?.dispose(); }

  #spot(at: Triple, tile: number): [x: number, y: number] {
    const [u, v] = ACROSS[(tile >> 1) as 0 | 1 | 2];
    return [(tile % COLUMNS) * TILE + PAD + (at[u]! - this.#low[u]!) * this.#scale, Math.floor(tile / COLUMNS) * TILE + PAD + (at[v]! - this.#low[v]!) * this.#scale];
  }
}
