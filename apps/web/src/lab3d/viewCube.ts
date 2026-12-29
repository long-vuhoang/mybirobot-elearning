/** Khối vuông có ba trục x, y, z. Kéo khối thì camera xoay theo, nên không ai phải chạm vào khung robot. Vẽ bằng canvas 2D vì chỉ có vài mặt phẳng. */
import * as THREE from 'three';

type Spot = [x: number, y: number];
const SIZE = 104, HALF = 0.62, ARROW = 1.5;
/** Màu quen dùng cho ba trục trong robot và đồ họa: x đỏ, y xanh lá, z xanh dương. */
const AXES = [{ name: 'x', color: 'tomato' }, { name: 'y', color: 'mediumseagreen' }, { name: 'z', color: 'dodgerblue' }] as const;
/** Kéo hết bề ngang khối thì camera quay chừng này vòng. */
const TURNS = 0.6;
const KEYS: Record<string, readonly [number, number] | undefined> = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] };

export interface CubeHands { /** Kéo ngang và kéo dọc, tính bằng phần của một vòng. */ turn(around: number, over: number): void; /** Bấm đúp: về góc nhìn đầu. */ home(): void }
export class ViewCube {
  readonly #pen: CanvasRenderingContext2D;
  readonly #canvas = document.createElement('canvas');
  readonly #quit = new AbortController();
  constructor(holder: HTMLElement, hands: CubeHands) {
    const { signal } = this.#quit, sharp = Math.min(devicePixelRatio, 2);
    this.#canvas.width = this.#canvas.height = SIZE * sharp;
    this.#pen = this.#canvas.getContext('2d')!;
    this.#pen.scale(sharp, sharp);
    holder.append(this.#canvas);
    let finger: number | null = null, last: Spot = [0, 0];
    holder.addEventListener('pointerdown', (event) => { if (finger !== null) return; finger = event.pointerId; last = [event.clientX, event.clientY]; holder.setPointerCapture(event.pointerId); }, { signal });
    holder.addEventListener('pointermove', (event) => { if (event.pointerId !== finger) return; hands.turn(((event.clientX - last[0]) / SIZE) * TURNS, ((event.clientY - last[1]) / SIZE) * TURNS); last = [event.clientX, event.clientY]; }, { signal });
    const drop = (event: PointerEvent): void => { if (event.pointerId === finger) finger = null; };
    holder.addEventListener('pointerup', drop, { signal });
    holder.addEventListener('pointercancel', drop, { signal });
    holder.addEventListener('dblclick', () => hands.home(), { signal });
    holder.addEventListener('keydown', (event) => { const by = KEYS[event.key]; if (!by) return; event.preventDefault(); hands.turn(...by); }, { signal });
  }
  dispose(): void { this.#quit.abort(); this.#canvas.remove(); }

  /** Vẽ khối đúng như camera đang nhìn thế giới. */
  draw(camera: THREE.Camera, colors: { face: string; edge: string }): void {
    const pen = this.#pen, look = new THREE.Matrix4().makeRotationFromQuaternion(camera.quaternion).invert(), scale = SIZE * 0.27, see = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z).applyMatrix4(look), at = ({ x, y }: THREE.Vector3): Spot => [SIZE / 2 + x * scale, SIZE / 2 - y * scale];
    pen.clearRect(0, 0, SIZE, SIZE);
    const arrows = AXES.map(({ name, color }, i) => ({ name, color, tip: see(...([0, 1, 2].map((j) => (i === j ? ARROW : 0)) as [number, number, number])) }));
    const arrow = ({ name, color, tip }: (typeof arrows)[number]): void => {
      const [x, y] = at(tip), long = Math.hypot(tip.x, tip.y) || 1, [ux, uy] = [tip.x / long, -tip.y / long], [fx, fy] = at(tip.clone().multiplyScalar(HALF / ARROW));
      pen.strokeStyle = pen.fillStyle = color;
      pen.lineWidth = 4;
      pen.lineCap = 'round';
      pen.beginPath(); pen.moveTo(fx, fy); pen.lineTo(x - ux * 5, y - uy * 5); pen.stroke();
      if (long > 0.35) { pen.beginPath(); pen.moveTo(x + ux * 4, y + uy * 4); pen.lineTo(x - ux * 6 - uy * 5.5, y - uy * 6 + ux * 5.5); pen.lineTo(x - ux * 6 + uy * 5.5, y - uy * 6 - ux * 5.5); pen.fill(); }
      pen.font = '700 13px "Be Vietnam Pro", sans-serif';
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      pen.fillText(name, Math.max(7, Math.min(SIZE - 7, x + ux * 11)), Math.max(8, Math.min(SIZE - 8, y + uy * 11)));
    };
    // Mũi tên chỉ ra sau thì khối che bớt, chỉ về phía mình thì đè lên khối.
    for (const one of arrows) if (one.tip.z < 0) arrow(one);
    for (const axis of [0, 1, 2]) for (const side of [-1, 1]) {
      const normal = see(...([0, 1, 2].map((j) => (j === axis ? side : 0)) as [number, number, number]));
      if (normal.z <= 0.01) continue;
      const corners = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => { const point = [0, 0, 0]; point[axis] = side * HALF; point[(axis + 1) % 3] = a * HALF; point[(axis + 2) % 3] = b * HALF; return at(see(point[0]!, point[1]!, point[2]!)); });
      pen.beginPath();
      corners.forEach(([x, y], i) => { if (i) pen.lineTo(x, y); else pen.moveTo(x, y); });
      pen.closePath();
      pen.globalAlpha = 0.55 + 0.45 * normal.z;
      pen.fillStyle = colors.face;
      pen.fill();
      pen.globalAlpha = 1;
      pen.lineWidth = 2;
      pen.lineJoin = 'round';
      pen.strokeStyle = colors.edge;
      pen.stroke();
    }
    for (const one of arrows) if (one.tip.z >= 0) arrow(one);
  }
}
