/** Cảnh của từng trò: nền, đường chạy, cổng, bục, thước đo. Mọi vật có liên quan tới luật đều lấy kích thước từ rules, để cái nhìn thấy đúng là cái được tính. */
import * as THREE from 'three';
import { BALL_RADIUS, dropOf, EDGE, GATE_HALF, GATES, type GameId, GOAL_HALF, GOAL_METERS, isTuned, PITCH_HALF, RACE_METERS, RAMP_FROM, RAMP_HALF, RAMP_LONG, rangeOf, ROAD_HALF, roughAt, SKATE_METERS, slopeOf, STONES, TERRAIN_HALF, TERRAIN_METERS, topOf } from '../rules/index.ts';

export type PlaceId = GameId | 'show';
type Spot = readonly [number, number, number];
/** Sân bóng nhìn từ trên cao xuống, vì ngang tầm thì robot che mất bóng. */
interface Place { sky: readonly [top: string, bottom: string]; ground: string; trees: string; /** Máy quay đứng ở đâu so với robot, và nhìn vào đâu. */ eye: Spot; look: Spot }
export const PLACES: Record<PlaceId, Place> = {
  race: { sky: ['#8fd3ff', '#e9f7ff'], ground: '#8ccf7a', trees: '#4d9a57', eye: [-1.55, -0.95, 0.9], look: [0.5, 0, 0.2] },
  hop: { sky: ['#ffc58f', '#fff1dc'], ground: '#f2c078', trees: '#d98c4a', eye: [1.5, -0.75, 0.42], look: [0, 0.05, 0.3] },
  gap: { sky: ['#8aa7ff', '#dfe7ff'], ground: '#5f76c9', trees: '#5f76c9', eye: [0.55, -2, 0.72], look: [0.35, 0, 0.12] },
  skate: { sky: ['#9fe3dc', '#effcfa'], ground: '#cfe6ee', trees: '#79bfcf', eye: [-1.75, 0, 1.05], look: [0.6, 0, 0.17] },
  slope: { sky: ['#ffb7a1', '#fff0e6'], ground: '#a7c86f', trees: '#5d9150', eye: [1.1, -3.9, 1.15], look: [1.45, 0, 0.3] },
  terrain: { sky: ['#b9a5f0', '#f3edff'], ground: '#c9ae86', trees: '#7f9a5b', eye: [-1.55, -0.95, 1], look: [0.5, 0, 0.12] },
  ball: { sky: ['#7cc6ff', '#e6f6ff'], ground: '#5dbb63', trees: '#3f8f55', eye: [-1.5, -0.1, 1.5], look: [0.7, 0, 0.1] },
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
  /** Bãi đất rộng có cây hai bên, cho cảnh có chiều sâu. farOnly: máy quay đứng ở bên hông thì bỏ hàng cây phía trước, kẻo che mất robot. */
  field({ ground, trees }: Place, length: number, away: number, farOnly = false): void {
    this.flat(80, 80, plain(ground), 0, 0, -0.002);
    for (let i = farOnly ? 1 : 0; i < 30; i += farOnly ? 2 : 1) {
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

function slope(to: Builder, degrees: number): void {
  const [ramp, summit] = slopeOf(degrees).boxes!, top = topOf(degrees), pitch = -ramp!.pitch!;
  to.field(PLACES.slope, 5, 2.4, true);
  for (const [one, color] of [[ramp!, '#f0b354'], [summit!, '#e59a3c']] as const) { const [x, y, z] = one.half, slab = block(2 * x, 2 * y, 2 * z, color); slab.rotation.y = one.pitch ? pitch : 0; to.put(slab, ...one.center); }
  // Vạch trắng ngang dốc để thấy robot đang lên tới đâu.
  for (let i = 1; i < 6; i++) { const share = i / 6, strip = block(0.03, 2 * RAMP_HALF, 0.006, '#fff'); strip.rotation.y = pitch; to.put(strip, RAMP_FROM + (top.x - RAMP_FROM) * share, 0, top.z * share + 0.001); }
  to.flat(0.05, 2 * RAMP_HALF, plain('#d6453d'), top.x + 0.03, 0, top.z + 0.002);
  const pole = solid(upright(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 10)), plain('#f7f7f7')), flag = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.18), plain('#e2574c', { side: THREE.DoubleSide })), board = sign(`${degrees}°`, 0.36);
  flag.rotation.x = Math.PI / 2; board.rotation.x = Math.PI / 2;
  to.put(pole, top.x + 1.1, RAMP_HALF - 0.12, top.z + 0.3); to.put(flag, top.x + 1.25, RAMP_HALF - 0.12, top.z + 0.5);
  to.put(board, RAMP_FROM + RAMP_LONG * 0.35, -RAMP_HALF - 0.12, 0.14);
}
function terrain(to: Builder, finishName: string): void {
  to.field(PLACES.terrain, TERRAIN_METERS, 2.2);
  // Mấy trăm viên dùng chung một hình và một lần vẽ, để máy yếu còn kịp.
  const stones = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), plain('#fff', { flatShading: true }), STONES.length), low = new THREE.Color('#d9bd92'), high = new THREE.Color('#a8623c'), most = roughAt(TERRAIN_METERS), pose = new THREE.Matrix4();
  STONES.forEach(({ center, half }, i) => { stones.setMatrixAt(i, pose.makeScale(2 * half[0], 2 * half[1], 2 * half[2]).setPosition(...center)); stones.setColorAt(i, low.clone().lerp(high, Math.min(1, Math.max(0, center[2] + half[2]) / most))); });
  stones.castShadow = stones.receiveShadow = true;
  // Hộp bao mặc định chỉ tính một viên, không tắt thì cả đoạn đường biến mất khi viên đó ra khỏi khung.
  stones.frustumCulled = false;
  to.root.add(stones);
  for (const y of [-TERRAIN_HALF, TERRAIN_HALF]) to.flat(TERRAIN_METERS + 1, 0.04, plain('#fff'), TERRAIN_METERS / 2, y * 1.03, 0.002);
  to.finish(TERRAIN_METERS, TERRAIN_HALF + 0.05, finishName);
  for (let meter = 2; meter < TERRAIN_METERS; meter += 2) { const board = sign(`${meter} m`, 0.32); board.rotation.set(Math.PI / 2, -Math.PI / 2 + 0.5, 0); to.put(board, meter, TERRAIN_HALF + 0.3, 0.12); }
}
function pitch(to: Builder): void {
  const white = plain('#fff'), long = GOAL_METERS + 1.6, post = (x: number, y: number, z: number): THREE.Mesh => solid(new THREE.BoxGeometry(x, y, z), white);
  to.field(PLACES.ball, 6, 2.6);
  for (let i = 0; i < 8; i += 2) to.flat(long / 8, 2 * PITCH_HALF, plain('#6cc972'), -0.8 + ((i + 0.5) * long) / 8);
  for (const y of [-PITCH_HALF, PITCH_HALF]) to.flat(long, 0.04, white, long / 2 - 0.8, y, 0.002);
  for (const x of [GOAL_METERS, 0.1]) to.flat(0.04, 2 * PITCH_HALF, white, x, 0, 0.002);
  for (const y of [-GOAL_HALF - 0.025, GOAL_HALF + 0.025]) to.put(post(0.05, 0.05, 0.8), GOAL_METERS, y, 0.4);
  to.put(post(0.05, 2 * GOAL_HALF + 0.1, 0.05), GOAL_METERS, 0, 0.8);
  const net = (width: number, height: number): THREE.Mesh => new THREE.Mesh(new THREE.PlaneGeometry(width, height, Math.round(width / 0.09), Math.round(height / 0.09)), new THREE.MeshBasicMaterial({ color: '#fff', wireframe: true, transparent: true, opacity: 0.55 })), back = net(2 * GOAL_HALF, 0.8);
  back.rotation.set(Math.PI / 2, Math.PI / 2, 0);
  to.put(back, GOAL_METERS + 0.55, 0, 0.4);
  for (const y of [-GOAL_HALF, GOAL_HALF]) { const side = net(0.55, 0.8); side.rotation.x = Math.PI / 2; to.put(side, GOAL_METERS + 0.275, y, 0.4); }
}
/** Quả bóng, chỗ đứng do mô phỏng tính. */
export function ball(): THREE.Mesh {
  const one = solid(new THREE.SphereGeometry(BALL_RADIUS, 32, 20), plain('#fff', { roughness: 0.5 })), corners = new THREE.IcosahedronGeometry(1).getAttribute('position'), seen = new Set<string>(), corner = new THREE.Vector3();
  for (let i = 0; i < corners.count; i++) {
    const key = corner.fromBufferAttribute(corners, i).toArray().map((value) => value.toFixed(3)).join();
    if (seen.has(key)) continue;
    seen.add(key);
    const spot = new THREE.Mesh(new THREE.CircleGeometry(0.38 * BALL_RADIUS, 5), plain('#1b2b33'));
    spot.position.copy(corner).multiplyScalar(1.004 * BALL_RADIUS);
    spot.lookAt(corner.multiplyScalar(2));
    one.add(spot);
  }
  return one;
}

/** setting: độ khó, chỉ dùng ở trò có thanh trượt. */
export function build(game: GameId, finishName: string, setting = isTuned(game) ? rangeOf(game).first : 0): THREE.Group {
  const to = new Builder(), draw: Record<GameId, () => void> = { race: () => race(to, finishName), hop: () => hop(to), gap: () => gap(to, setting), skate: () => skate(to, finishName), slope: () => slope(to, setting), terrain: () => terrain(to, finishName), ball: () => pitch(to) };
  draw[game]();
  return to.root;
}
/** Kéo thanh trượt là dựng lại bục, không dọn thì bộ nhớ card đồ họa đầy dần. */
export function discard(group: THREE.Object3D): void {
  group.removeFromParent();
  group.traverse((one) => { if (!(one instanceof THREE.Mesh)) return; const material = one.material as THREE.MeshStandardMaterial; one.geometry.dispose(); material.map?.dispose(); material.dispose(); if (one instanceof THREE.InstancedMesh) one.dispose(); });
}
/** Bánh patin, theo thứ tự các thân có tên trong mô phỏng. */
export const WHEELS = ['left_front_wheel', 'left_rear_wheel', 'right_front_wheel', 'right_rear_wheel'];
export function wheel(): THREE.Mesh { const one = solid(new THREE.CylinderGeometry(0.03, 0.03, 0.022, 24), plain('#ff5d73', { roughness: 0.4 })); one.add(new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.026, 12), plain('#fff'))); return one; }
