/** Phụ kiện dựng bằng hình khối đơn giản. Gốc tọa độ: x hướng ra trước mặt, y sang trái, z lên trên, đơn vị là bề ngang thân robot.
 *  Thêm món mới: thêm một mục vào MAKE, tên hiện ra ở text.ts của màn Robot của em, rồi chạy apps/web/tests/wear-pictures.ts để có hình nhỏ. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type P = [number, number, number];
const mat = (color: number, rough = 0.7, more: object = {}): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color, roughness: rough, ...more });
const put = (g: THREE.BufferGeometry, m: THREE.Material, at: P = [0, 0, 0], turn: P = [0, 0, 0], scale: P = [1, 1, 1]): THREE.Mesh => { const mesh = new THREE.Mesh(g, m); mesh.position.set(...at); mesh.rotation.set(...turn); mesh.scale.set(...scale); mesh.castShadow = true; return mesh; };
const ball = (r: number, m: THREE.Material, at: P, scale?: P): THREE.Mesh => put(new THREE.SphereGeometry(r, 20, 14), m, at, undefined, scale);
/** Ống thuôn dần đi qua các điểm: sừng, tóc, ria. */
function limb(points: P[], from: number, to: number, m: THREE.Material): THREE.Group {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), group = new THREE.Group(), N = 18, up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < N; i++) { const a = curve.getPoint(i / N), b = curve.getPoint((i + 1) / N), ra = from + ((to - from) * i) / N, rb = from + ((to - from) * (i + 1)) / N, mesh = new THREE.Mesh(new THREE.CylinderGeometry(rb, ra, a.distanceTo(b) * 1.04, 14), m); mesh.position.copy(a).add(b).multiplyScalar(0.5); mesh.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); mesh.castShadow = true; group.add(mesh, ball(rb, m, b.toArray() as P)); }
  group.add(ball(from, m, points[0]!)); return group;
}
const X = Math.PI / 2;
const heartShape = (r: number): THREE.Shape => { const s = new THREE.Shape(); s.moveTo(0, -r); s.bezierCurveTo(-1.5 * r, 0, -0.9 * r, 1.25 * r, 0, 0.5 * r); s.bezierCurveTo(0.9 * r, 1.25 * r, 1.5 * r, 0, 0, -r); return s; };
/** top: phụ kiện đội đầu, gốc ở đỉnh thân. face: phụ kiện trên mặt, gốc ở mặt trước. */
const ANCHOR: Record<string, 'top' | 'face'> = { horns: 'top', hat: 'top', hair: 'top', glasses: 'face', beard: 'face' };
const both = (make: (side: number) => THREE.Object3D[]): THREE.Object3D[] => [...make(1), ...make(-1)];
const MAKE: Record<string, () => THREE.Object3D[]> = {
  'horns/deer': () => { const m = mat(0x8a5a33, 0.85); return both((s) => [limb([[0, s * 0.22, -0.02], [-0.02, s * 0.36, 0.2], [0.02, s * 0.42, 0.44], [0.06, s * 0.34, 0.66]], 0.04, 0.018, m), limb([[-0.01, s * 0.36, 0.2], [0.09, s * 0.47, 0.3], [0.12, s * 0.5, 0.42]], 0.028, 0.014, m), limb([[0.01, s * 0.42, 0.42], [-0.02, s * 0.56, 0.52], [-0.02, s * 0.6, 0.62]], 0.026, 0.012, m)]); },
  'horns/devil': () => { const m = mat(0xc8202f, 0.35); return both((s) => [limb([[0, s * 0.24, -0.04], [0, s * 0.4, 0.12], [0.02, s * 0.42, 0.3], [0.03, s * 0.32, 0.46]], 0.085, 0.006, m)]); },
  'horns/unicorn': () => { const cone = put(new THREE.ConeGeometry(0.085, 0.62, 24), mat(0xffe08a, 0.3), [0.18, 0, 0.27], [X, 0, 0]); const g = new THREE.Group(); g.add(cone); const pink = mat(0xf48fb1, 0.4); for (let i = 0; i < 5; i++) g.add(put(new THREE.TorusGeometry(0.078 - i * 0.015, 0.011, 8, 24), pink, [0.18, 0, 0.02 + i * 0.105], [0.18, 0, 0])); g.rotation.y = 0.28; return [g]; },
  'hat/santa': () => { const red = mat(0xd62839, 0.85), white = mat(0xffffff, 0.95); return [put(new THREE.TorusGeometry(0.36, 0.085, 14, 36), white, [0, 0, 0.03]), limb([[0, 0, 0.02], [0, 0, 0.24], [-0.04, -0.12, 0.46], [-0.06, -0.34, 0.5], [-0.07, -0.5, 0.36]], 0.35, 0.045, red), ball(0.1, white, [-0.07, -0.53, 0.29])]; },
  'hat/wizard': () => { const blue = mat(0x4338a8, 0.8), gold = mat(0xffc93c, 0.4); return [put(new THREE.CylinderGeometry(0.66, 0.66, 0.03, 40), blue, [0, 0, 0.02], [X, 0, 0]), limb([[0, 0, 0.02], [0, 0, 0.36], [-0.05, 0.04, 0.68], [-0.18, 0.08, 0.9]], 0.36, 0.015, blue), put(new THREE.TorusGeometry(0.36, 0.035, 10, 36), gold, [0, 0, 0.07]), ...[[0.34, 0.06, 0.22], [0.24, -0.16, 0.34], [0.17, 0.1, 0.5]].map((p) => ball(0.035, gold, p as P))]; },
  'hat/party': () => { const cone = put(new THREE.ConeGeometry(0.3, 0.72, 32), mat(0x2ec4b6, 0.6), [0, 0, 0.35], [X, 0, 0]), dots = [0xffd93d, 0xe85d9e, 0xf4f6f8, 0xf3722c]; return [cone, ball(0.09, mat(0xe85d9e, 0.95), [0, 0, 0.74]), ...Array.from({ length: 15 }, (_, i) => { const h = 0.08 + (i / 15) * 0.5, a = i * 2.4, r = 0.3 * (1 - h / 0.72) + 0.004; return ball(0.032, mat(dots[i % 4]!, 0.6), [r * Math.cos(a), r * Math.sin(a), h]); })]; },
  'hair/curly': () => { const m = mat(0x6b3e26, 0.95), out: THREE.Object3D[] = []; for (let i = 0; i < 46; i++) { const y = 1 - (i / 45) * 0.92, r = Math.sqrt(1 - y * y), a = i * 2.39996; out.push(ball(0.13 + (i % 3) * 0.018, m, [0.36 * r * Math.cos(a) - 0.05, 0.48 * r * Math.sin(a), 0.02 + y * 0.28])); } return out; },
  'hair/mohawk': () => { const colors = [0xe85d9e, 0xf3722c, 0xffd93d, 0x2ec4b6, 0x3aa0e8]; return Array.from({ length: 9 }, (_, i) => { const t = i / 8, x = 0.36 - t * 0.72; return put(new THREE.ConeGeometry(0.075, 0.34 + 0.2 * Math.sin(t * Math.PI), 12), mat(colors[i % 5]!, 0.7), [x, 0, 0.15 + 0.08 * Math.sin(t * Math.PI)], [X, 0, 0], [1, 1, 0.75]); }); },
  'hair/long': () => { const m = mat(0xf2b632, 0.85), out: THREE.Object3D[] = [ball(0.5, m, [-0.06, 0, -0.02], [0.86, 1.08, 0.42])]; for (let i = 0; i < 15; i++) { const a = X * 0.75 + (i / 14) * (2 * Math.PI - X * 1.5), c = Math.cos(a), s = Math.sin(a); out.push(limb([[0.4 * c - 0.05, 0.5 * s, 0.04], [0.48 * c - 0.06, 0.6 * s, -0.24], [0.47 * c - 0.06, 0.58 * s, -0.62], [0.5 * c - 0.06, 0.62 * s, -0.86]], 0.1, 0.035, m)); } return out; },
  'glasses/eyes': () => { const white = mat(0xffffff, 0.25), black = mat(0x15181b, 0.2); return both((s) => [ball(0.17, white, [0.02, s * 0.2, 0], [0.55, 1, 1.12]), ball(0.085, black, [0.1, s * 0.18, -0.01], [0.35, 1, 1.1]), ball(0.028, white, [0.13, s * 0.18 + 0.03, 0.045])]); },
  'glasses/round': () => { const rim = mat(0x23272b, 0.3), glass = mat(0xbfe6f2, 0.05, { transparent: true, opacity: 0.45 }); return [...both((s) => [put(new THREE.TorusGeometry(0.17, 0.024, 12, 36), rim, [0.06, s * 0.21, 0], [0, X, 0]), put(new THREE.CircleGeometry(0.16, 32), glass, [0.06, s * 0.21, 0], [0, X, 0]), limb([[0.05, s * 0.38, 0.03], [-0.2, s * 0.5, 0.04], [-0.42, s * 0.52, 0.02]], 0.018, 0.016, rim)]), limb([[0.06, 0.045, 0.03], [0.08, 0, 0.055], [0.06, -0.045, 0.03]], 0.018, 0.018, rim)]; },
  'glasses/shades': () => { const black = mat(0x111416, 0.08, { metalness: 0.4 }); const lens = new THREE.Shape(); lens.moveTo(-0.2, 0.1); lens.lineTo(0.2, 0.1); lens.bezierCurveTo(0.2, -0.1, 0.1, -0.17, 0, -0.16); lens.bezierCurveTo(-0.14, -0.15, -0.2, -0.06, -0.2, 0.1); const g = new THREE.ExtrudeGeometry(lens, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012 }); return [...both((s) => [put(g, black, [0.05, s * 0.23, 0], [X, X, 0], [s, 1, 1]), limb([[0.05, s * 0.43, 0.08], [-0.2, s * 0.52, 0.08], [-0.42, s * 0.52, 0.05]], 0.022, 0.018, black)]), put(new THREE.BoxGeometry(0.04, 0.14, 0.035), black, [0.07, 0, 0.08])]; },
  'glasses/hearts': () => { const pink = mat(0xf0436a, 0.12, { transparent: true, opacity: 0.92 }), rim = mat(0xffffff, 0.4); return [...both((s) => [put(new THREE.ExtrudeGeometry(heartShape(0.17), { depth: 0.03, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.015 }), pink, [0.05, s * 0.22, 0], [X, X, 0]), limb([[0.05, s * 0.42, 0.05], [-0.2, s * 0.52, 0.05], [-0.42, s * 0.52, 0.03]], 0.018, 0.016, rim)]), limb([[0.07, 0.06, 0.03], [0.09, 0, 0.05], [0.07, -0.06, 0.03]], 0.018, 0.018, rim)]; },
  'beard/moustache': () => { const m = mat(0x3b2416, 0.9); return both((s) => [limb([[0.05, s * 0.015, -0.3], [0.08, s * 0.13, -0.34], [0.05, s * 0.27, -0.31], [0.03, s * 0.35, -0.21]], 0.062, 0.01, m)]); },
  'beard/santa': () => { const m = mat(0xffffff, 0.98), out: THREE.Object3D[] = []; for (let i = 0; i < 34; i++) { const row = Math.floor(i / 8), t = (i % 8) / 7 - 0.5, w = 0.42 - row * 0.085; out.push(ball(0.1 - row * 0.006, m, [0.04 + 0.03 * Math.cos(t * 3), t * 2 * w, -0.34 - row * 0.12 - 0.1 * (0.25 - t * t) + (i % 2) * 0.02], [0.75, 1, 1])); } return [...out, ...both((s) => [limb([[0.11, s * 0.02, -0.29], [0.13, s * 0.14, -0.32], [0.1, s * 0.28, -0.27]], 0.065, 0.02, m)])]; },
  'beard/goatee': () => { const m = mat(0x23272b, 0.9); return [limb([[0.05, 0, -0.4], [0.08, 0, -0.52], [0.12, 0, -0.7]], 0.1, 0.012, m), ...both((s) => [limb([[0.05, s * 0.02, -0.29], [0.06, s * 0.13, -0.31], [0.05, s * 0.2, -0.36]], 0.035, 0.01, m)])]; },
};
/** Các món theo từng chỗ đeo. */
export const WARDROBE: Record<string, string[]> = {};
for (const key of Object.keys(MAKE)) { const [slot, kind] = key.split('/') as [string, string]; WARDROBE[slot] = [...(WARDROBE[slot] ?? []), kind]; }

/** Gộp mọi khối cùng chất liệu thành một lưới. Tóc dài gồm hơn năm trăm khối nhỏ, để rời thì máy yếu vẽ không kịp. */
function fuse(objects: THREE.Object3D[]): THREE.Group {
  const loose = new THREE.Group(), body = new THREE.Group(), byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
  loose.add(...objects);
  loose.updateMatrixWorld(true);
  loose.traverse((one) => {
    if (!(one instanceof THREE.Mesh)) return;
    const flat = one.geometry.index ? one.geometry.toNonIndexed() : one.geometry.clone(), material = one.material as THREE.Material;
    byMaterial.set(material, [...(byMaterial.get(material) ?? []), flat.applyMatrix4(one.matrixWorld)]);
    one.geometry.dispose();
  });
  for (const [material, pieces] of byMaterial) { const mesh = new THREE.Mesh(mergeGeometries(pieces), material); mesh.castShadow = true; body.add(mesh); for (const piece of pieces) piece.dispose(); }
  return body;
}

/** null khi không có món này, ví dụ món đã bị bỏ khỏi bản web mới. */
export function dress(slot: string, kind: string): { anchor: 'top' | 'face'; body: THREE.Group } | null {
  const make = Object.hasOwn(MAKE, `${slot}/${kind}`) ? MAKE[`${slot}/${kind}`] : undefined;
  if (!make) return null;
  return { anchor: ANCHOR[slot]!, body: fuse(make()) };
}
export function discard(body: THREE.Object3D): void { body.removeFromParent(); body.traverse((one) => { if (one instanceof THREE.Mesh) { one.geometry.dispose(); for (const material of [one.material].flat() as THREE.Material[]) material.dispose(); } }); }
