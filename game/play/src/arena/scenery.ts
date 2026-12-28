/** Cảnh của từng trò: nền, đường chạy, cổng, bục, thước đo. Mọi vật có liên quan tới luật đều lấy kích thước từ rules, để cái nhìn thấy đúng là cái được tính. */
import * as THREE from 'three';
import { dropOf, EDGE, GAP, GATE_HALF, GATES, type GameId, RACE_METERS, ROAD_HALF, SKATE_METERS } from '../rules/index.ts';

export type PlaceId = GameId | 'show';
type Spot = readonly [number, number, number];
interface Place { sky: readonly [top: string, bottom: string]; ground: string; trees: string; /** Máy quay đứng ở đâu so với robot, và nhìn vào đâu. */ eye: Spot; look: Spot }
export const PLACES: Record<PlaceId, Place> = {
  race: { sky: ['#8fd3ff', '#e9f7ff'], ground: '#8ccf7a', trees: '#4d9a57', eye: [-1.55, -0.95, 0.9], look: [0.5, 0, 0.2] },
  hop: { sky: ['#ffc58f', '#fff1dc'], ground: '#f2c078', trees: '#d98c4a', eye: [1.5, -0.75, 0.42], look: [0, 0.05, 0.3] },
  gap: { sky: ['#8aa7ff', '#dfe7ff'], ground: '#5f76c9', trees: '#5f76c9', eye: [0.55, -2, 0.72], look: [0.35, 0, 0.12] },
  skate: { sky: ['#9fe3dc', '#effcfa'], ground: '#cfe6ee', trees: '#79bfcf', eye: [-1.75, 0, 1.05], look: [0.6, 0, 0.17] },
  show: { sky: ['#000', '#000'], ground: '#000', trees: '#000', eye: [1.35, -0.75, 0.55], look: [0, 0, 0.27] },
};

type Draw = (pen: CanvasRenderingContext2D, width: number, height: number) => void;
export function paint(width: number, height: number, draw: Draw): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width, height });
  draw(canvas.getContext('2d')!, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
const plain = (color: string, rest: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...rest });
const solid = (shape: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh => { const mesh = new THREE.Mesh(shape, material); mesh.castShadow = mesh.receiveShadow = true; return mesh; };
const block = (x: number, y: number, z: number, color: string): THREE.Mesh => solid(new THREE.BoxGeometry(x, y, z), plain(color));
/** Trục của three.js là y, trong cảnh này trục đứng là z. */
const upright = <T extends THREE.BufferGeometry>(shape: T): T => shape.rotateX(Math.PI / 2);

/** Biển chữ, hai mặt đều đọc được. */
function sign(text: string, width: number, ink = '#fff', board = '#1b2b33'): THREE.Mesh {
  const map = paint(256, 128, (pen) => { pen.fillStyle = board; pen.beginPath(); pen.roundRect(4, 4, 248, 120, 34); pen.fill(); pen.fillStyle = ink; pen.font = '800 68px "Be Vietnam Pro", system-ui'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillText(text, 128, 68); });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, width / 2), new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide }));
}
const checkers: Draw = (pen) => { for (let i = 0; i < 32; i++) for (let k = 0; k < 4; k++) { pen.fillStyle = (i + k) % 2 ? '#111' : '#fff'; pen.fillRect(i * 8, k * 8, 8, 8); } };

class Builder {
  readonly root = new THREE.Group();
  put(one: THREE.Object3D, x: number, y: number, z: number): THREE.Object3D { one.position.set(x, y, z); this.root.add(one); return one; }
  /** Mảng màu nằm sát đất. Mảng nào phải nằm trên thì đặt z lớn hơn. */
  flat(length: number, width: number, material: THREE.Material, x: number, y = 0, z = 0.001): void { const mesh = new THREE.Mesh(new THREE.PlaneGeometry(length, width), material); mesh.receiveShadow = true; this.put(mesh, x, y, z); }
  /** Bãi đất rộng có cây hai bên, cho cảnh có chiều sâu. */
  field({ ground, trees }: Place, length: number, away: number): void {
    this.flat(80, 80, plain(ground), 0, 0, -0.002);
    for (let i = 0; i < 30; i++) {
      const size = 0.5 + ((i * 29) % 9) * 0.05, x = -3 + (i * (length + 6)) / 30 + ((i * 37) % 7) * 0.08, y = (i % 2 ? 1 : -1) * (away + ((i * 53) % 11) * 0.16);
      this.put(solid(upright(new THREE.ConeGeometry(0.24 * size, 0.75 * size, 7)), plain(trees, { flatShading: true })), x, y, 0.5 * size);
      this.put(solid(upright(new THREE.CylinderGeometry(0.03, 0.04, 0.2, 6)), plain('#8a5a3b')), x, y, 0.08);
    }
  }
  /** Vạch đích ô cờ và cổng ghi ĐÍCH. */
  finish(x: number, half: number, name: string): void {
    this.put(new THREE.Mesh(new THREE.PlaneGeometry(2 * half, 0.24).rotateZ(Math.PI / 2), plain('#fff', { map: paint(256, 32, checkers) })), x + 0.12, 0, 0.004);
    for (const y of [-half - 0.1, half + 0.1]) this.put(block(0.05, 0.05, 1.1, '#1c7484'), x + 0.1, y, 0.55);
    this.put(block(0.05, 2 * half + 0.25, 0.24, '#45bccd'), x + 0.1, 0, 1.08);
    const board = sign(name, 0.42, '#06181c', '#45bccd');
    board.rotation.set(Math.PI / 2, -Math.PI / 2, 0);
    this.put(board, x + 0.07, 0, 1.08);
  }
}

function race(to: Builder, finishName: string): void {
  const long = RACE_METERS + 3, middle = RACE_METERS / 2 + 0.2, white = plain('#fff');
  to.field(PLACES.race, RACE_METERS, 2.3);
  to.flat(long, 2 * ROAD_HALF, plain('#d9614c'), middle);
  for (const y of [-ROAD_HALF, -ROAD_HALF / 3, ROAD_HALF / 3, ROAD_HALF]) to.flat(long, 0.035, white, middle, y, 0.002);
  to.flat(0.05, 2 * ROAD_HALF, white, 0.12, 0, 0.003);
  to.finish(RACE_METERS, ROAD_HALF, finishName);
  for (let meter = 1; meter < RACE_METERS; meter++) { const board = sign(`${meter} m`, 0.3); board.rotation.set(Math.PI / 2, -Math.PI / 2 + 0.5, 0); to.put(board, meter, ROAD_HALF + 0.25, 0.1); }
}
/** Thước vẽ cao hơn mức nhảy cao nhất đo được một chút. */
const RULER_CM = 20, RULER_TURN = 0.46;
function hop(to: Builder): void {
  to.field(PLACES.hop, 3, 2.3);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.012, 8, 64), plain('#e06a3b'));
  to.put(solid(upright(new THREE.CylinderGeometry(0.62, 0.62, 0.004, 48)), plain('#f7efe2')), 0, 0, 0.001);
  to.put(ring, 0, 0, 0.004);
  const map = paint(192, 512, (pen) => {
    pen.fillStyle = '#fffdf5'; pen.beginPath(); pen.roundRect(0, 0, 192, 540, 28); pen.fill();
    for (let cm = 0; cm <= RULER_CM; cm++) { const y = 512 - cm * 24, big = cm % 5 === 0; pen.fillStyle = cm >= 15 ? '#d6453d' : '#24323a'; pen.fillRect(0, y - 4, big ? 78 : 40, big ? 9 : 5); if (big && cm) { pen.font = '800 62px system-ui'; pen.fillText(String(cm), 92, y + 21); } }
  }), high = 512 / 2400, plate = new THREE.Mesh(new THREE.PlaneGeometry(0.08, high), plain('#fff', { map, side: THREE.DoubleSide, transparent: true })), mark = block(0.004, 0.13, 0.006, '#ff3b6b');
  plate.rotation.set(Math.PI / 2, Math.PI / 2 - RULER_TURN, 0);
  plate.castShadow = true;
  to.put(plate, 0.14, 0.3, high / 2);
  mark.name = 'mark'; mark.rotation.z = -RULER_TURN; mark.visible = false;
  to.put(mark, 0.145, 0.295, 0);
}
function gap(to: Builder, cm: number): void {
  const wide = cm / 100, slab = (from: number, until: number, top: number, edge: number): void => {
    to.put(block(until - from, 1.3, 1.6, '#4a5fb0'), (from + until) / 2, 0, top - 0.803);
    to.put(block(until - from + 0.02, 1.33, 0.03, '#f6c667'), (from + until) / 2, 0, top - 0.0152);
    to.flat(0.05, 1.33, plain('#d6453d'), edge, 0, top + 0.003);
  };
  slab(-1.2, EDGE, 0, EDGE - 0.016);
  slab(EDGE + wide, EDGE + wide + 1.7, -dropOf(cm), EDGE + wide + 0.016);
  const board = sign(`${cm} cm`, 0.34);
  board.rotation.x = Math.PI / 2;
  to.put(board, EDGE + wide / 2, -0.7, -0.28);
  const cloud = plain('#f4f7ff', { roughness: 1 });
  for (const [x, y, z, r] of [[-1.6, 2.6, -0.5, 0.5], [2.6, 2.9, -0.2, 0.62], [0.8, 3.4, -0.8, 0.7], [3.6, 1.5, -0.9, 0.4]] as const) for (const [side, share] of [[0, 1], [-0.7, 0.7], [0.75, 0.66]] as const) to.put(new THREE.Mesh(new THREE.SphereGeometry(r * share, 20, 14), cloud), x + side * r, y, z);
}
function skate(to: Builder, finishName: string): void {
  const half = 1.3;
  to.field(PLACES.skate, SKATE_METERS, 2.5);
  to.flat(SKATE_METERS + 3, 2 * half, plain('#f7fdff', { roughness: 0.25 }), SKATE_METERS / 2 + 0.3);
  GATES.forEach(([x, y], i) => {
    for (const side of [-1, 1]) for (const [shape, color, z] of [[upright(new THREE.CylinderGeometry(0.022, 0.03, 0.42, 14)), i % 2 ? '#2f6bd8' : '#e2574c', 0.21], [new THREE.SphereGeometry(0.045, 16, 12), '#ffd23f', 0.44]] as const) { const part = solid(shape, plain(color)); part.name = `gate-${i}`; part.userData.color = color; to.put(part, x, y + side * GATE_HALF, z); }
  });
  to.finish(SKATE_METERS, half, finishName);
}

export function build(game: GameId, finishName: string, cm: number = GAP.first): THREE.Group {
  const to = new Builder();
  if (game === 'race') race(to, finishName); else if (game === 'hop') hop(to); else if (game === 'gap') gap(to, cm); else skate(to, finishName);
  return to.root;
}
/** Kéo thanh trượt là dựng lại bục, không dọn thì bộ nhớ card đồ họa đầy dần. */
export function discard(group: THREE.Object3D): void {
  group.removeFromParent();
  group.traverse((one) => { if (!(one instanceof THREE.Mesh)) return; const material = one.material as THREE.MeshStandardMaterial; one.geometry.dispose(); material.map?.dispose(); material.dispose(); });
}
/** Bánh patin, theo thứ tự các thân có tên trong mô phỏng. */
export const WHEELS = ['left_front_wheel', 'left_rear_wheel', 'right_front_wheel', 'right_rear_wheel'];
export function wheel(): THREE.Mesh { const one = solid(new THREE.CylinderGeometry(0.03, 0.03, 0.022, 24), plain('#ff5d73', { roughness: 0.4 })); one.add(new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.026, 12), plain('#fff'))); return one; }
