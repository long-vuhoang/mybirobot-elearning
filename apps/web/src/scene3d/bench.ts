/** Một robot đã dựng xong, mang theo đồ trang trí. Màn nào cần vẽ robot của học sinh thì dựng một bệ rồi đặt vào cảnh của mình. */
import type { RobotLook, RobotName, RobotSticker, RobotStroke } from 'contracts';
import * as THREE from 'three';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { discard, dress } from './dress.ts';
import { BARE, touchesOf, type Triple } from './look.ts';
import { Paint } from './paint.ts';
import { MOTOR, SHELL } from './palette.ts';
import { loadModel, type RobotModel } from './robots.ts';
import { stickerTexture } from './stickers.ts';

/** Cạnh gập quá góc này thì tô thành cạnh sắc. */
const CREASE = Math.PI / 5;
/** Mặt nghiêng quá so với hướng dán thì bỏ, vì ở đó hình bị kéo thành vệt. */
const LEAST_FACING = 0.35;
/** Chừa chỗ cho mũ và sừng khi lấy khung hình, theo bề ngang thân. */
const CROWN = 0.62;
type RobotPart = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
interface Piece { part: string; mesh: RobotPart; paint: Paint; plain: string; /** Màu và các nét đang có trên khối này, để biết khi nào phải vẽ lại. */ painted: string }
interface Extra { key: unknown; remove(): void }

/** Nhường trình duyệt một nhịp giữa hai việc nặng, để trang không khựng. */
const breathe = (): Promise<void> => new Promise((resolve) => { setTimeout(resolve); });
/** Dùng tạm trong follow, để không tạo đối tượng mới mỗi khung hình cho từng lưới. */
const aside = new THREE.Vector3();
const ids = new WeakMap<object, number>();
let lastId = 0;
const idOf = (one: object): number => { let id = ids.get(one); if (id === undefined) { id = ++lastId; ids.set(one, id); } return id; };

export class Bench {
  readonly name: RobotName;
  readonly root = new THREE.Group();
  readonly model: RobotModel;
  /** Khối bao robot kể cả chỗ đội mũ, tính ở tư thế đứng yên. */
  readonly frame = new THREE.Box3();
  readonly parts: string[];
  readonly #pieces: Piece[];
  readonly #anchors = { top: new THREE.Group(), face: new THREE.Group() };
  #extras: Extra[] = [];
  #look: RobotLook = BARE;

  static async build(name: RobotName): Promise<Bench> {
    const model = await loadModel(name), pieces: Piece[] = [];
    for (const { part, dark, vertices, indices } of model.meshes) {
      await breathe();
      const raw = new THREE.BufferGeometry();
      raw.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
      raw.setIndex(new THREE.BufferAttribute(indices, 1));
      const geometry = toCreasedNormals(raw, CREASE), plain = dark ? MOTOR : SHELL, mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: plain, roughness: 0.55 }));
      mesh.castShadow = mesh.receiveShadow = true;
      pieces.push({ part, mesh, paint: new Paint(geometry), plain, painted: '' });
    }
    return new Bench(name, model, pieces);
  }

  private constructor(name: RobotName, model: RobotModel, pieces: Piece[]) {
    this.name = name;
    this.model = model;
    this.#pieces = pieces;
    this.parts = [...new Set(pieces.map(({ part }) => part))];
    this.root.add(...pieces.map(({ mesh }) => mesh));
    this.pose(0);
    this.root.updateMatrixWorld(true);
    // Đặt thân robot vào giữa bệ, chỗ thấp nhất chạm mặt bệ.
    const all = new THREE.Box3().setFromObject(this.root), torso = this.#meshOf('base'), body = new THREE.Box3().setFromObject(torso), middle = body.getCenter(new THREE.Vector3());
    this.root.position.set(-middle.x, -middle.y, -all.min.z);
    this.root.updateMatrixWorld(true);
    this.#placeAnchors(torso);
    this.frame.setFromObject(this.root);
    this.frame.max.z += (body.max.y - body.min.y) * CROWN;
  }

  get meshes(): RobotPart[] { return this.#pieces.map(({ mesh }) => mesh); }
  get look(): RobotLook { return this.#look; }
  partOf(mesh: THREE.Object3D): string { return this.#pieces.find((piece) => piece.mesh === mesh)!.part; }
  glow(part: string | null): void { for (const { part: own, mesh } of this.#pieces) mesh.material.emissive.set(mesh.material.color).multiplyScalar(own === part ? 0.45 : 0); }

  /** Đặt robot theo khung hình thứ at của động tác mẫu. blend: đã đi được bao nhiêu phần tới khung kế tiếp. home: đã về tư thế đứng yên bao nhiêu phần. */
  pose(at: number, blend = 0, home = 0): void {
    const { frames } = this.model, here = frames[at]!, next = frames[Math.min(at + 1, frames.length - 1)]!, rest = frames[0]!, position = new THREE.Vector3(), turn = new THREE.Quaternion();
    this.#pieces.forEach(({ mesh }, i) => {
      const k = i * 7, toward = (to: Float32Array, share: number): void => { if (share) { mesh.position.lerp(position.fromArray(to, k), share); mesh.quaternion.slerp(turn.set(to[k + 4]!, to[k + 5]!, to[k + 6]!, to[k + 3]!), share); } };
      mesh.position.fromArray(here, k);
      mesh.quaternion.set(here[k + 4]!, here[k + 5]!, here[k + 6]!, here[k + 3]!);
      toward(next, blend);
      // Robot chân đi tại chỗ: trừ quãng đường của thân, là khối đầu tiên.
      if (this.name === 'biped') { mesh.position.x -= here[0]! - rest[0]!; mesh.position.y -= here[1]! - rest[1]!; }
      toward(rest, home);
    });
  }

  /** Đặt robot theo mô phỏng: bodies là tên các thân, to là chỗ đứng của chúng, mỗi thân bảy số x y z qw qx qy qz. from và share: đang ở giữa hai khung hình.
   *  Sau lần gọi đầu, robot đứng theo tọa độ của cảnh chứ không còn ở giữa bệ, nên mặc đồ trước rồi hãy gọi. */
  follow(bodies: readonly string[], to: Float32Array, from = to, share = 1): void {
    this.root.position.set(0, 0, 0);
    const at = new THREE.Vector3(), turn = new THREE.Quaternion(), next = new THREE.Quaternion();
    this.#pieces.forEach(({ mesh }, i) => {
      const { body, offset: [x, y, z, w, a, b, c] } = this.model.meshes[i]!, k = bodies.indexOf(body) * 7;
      if (k < 0) throw new Error(`Mô phỏng thiếu thân "${body}"`);
      const place = (poses: Float32Array, spin: THREE.Quaternion): THREE.Quaternion => spin.set(poses[k + 4]!, poses[k + 5]!, poses[k + 6]!, poses[k + 3]!);
      place(from, turn).slerp(place(to, next), share);
      mesh.position.set(x!, y!, z!).applyQuaternion(turn).add(at.fromArray(from, k).lerp(aside.fromArray(to, k), share));
      mesh.quaternion.copy(turn).multiply(next.set(a!, b!, c!, w!));
    });
  }

  /** Vẽ lại theo bộ trang trí, phần nào không đổi thì giữ nguyên. Robot phải đang ở tư thế đứng yên: sticker dán ngang qua khớp được tính ở tư thế này, để lần sau mở lại vẫn ra y như vậy. */
  dress(look: RobotLook): void {
    if (this.#look === look) return;
    this.#look = look;
    this.root.updateMatrixWorld(true);
    for (const piece of this.#pieces) this.#color(piece, look);
    const wanted: { key: unknown; make(): (() => void) | null }[] = [
      ...look.stickers.map((sticker) => ({ key: sticker, make: () => this.#stick(sticker) })),
      ...Object.entries(look.wear).map(([slot, kind]) => ({ key: `${slot}/${kind}`, make: () => { const item = dress(slot, kind); if (!item) return null; this.#anchors[item.anchor].add(item.body); return () => discard(item.body); } })),
    ];
    this.#extras = this.#extras.filter(({ key, remove }) => { const stays = wanted.some((one) => one.key === key); if (!stays) remove(); return stays; });
    for (const { key, make } of wanted) if (!this.#extras.some((one) => one.key === key)) { const remove = make(); if (remove) this.#extras.push({ key, remove }); }
  }

  /** Một đoạn cọ đang vẽ dở, hiện ngay chưa cần chờ nhả chuột. Nhả chuột rồi thì dress() vẽ lại cả bộ. */
  draw(mesh: THREE.Object3D, from: Triple, to: { at: Triple; normal: Triple }, size: number, color: string | null): void {
    const piece = this.#pieces.find((one) => one.mesh === mesh)!, own = this.#look.colors[piece.part] ?? piece.plain;
    if (!piece.mesh.material.map) { piece.paint.fill(own); this.#wearPaint(piece); }
    piece.paint.line(from, to, size, color ?? own);
    piece.painted = '';
  }

  textures(): THREE.Texture[] { return this.#pieces.flatMap(({ paint }) => paint.texture ?? []); }

  dispose(): void {
    for (const { remove } of this.#extras) remove();
    for (const { mesh, paint } of this.#pieces) { mesh.geometry.dispose(); mesh.material.dispose(); paint.dispose(); }
    this.root.removeFromParent();
  }

  #meshOf(part: string): RobotPart { return this.#pieces.find((piece) => piece.part === part)!.mesh; }
  /** Bộ phận gồm vài khối thì lấy khối gần điểm chạm nhất. */
  #near(part: string, at: Triple): Piece | undefined {
    const point = new THREE.Vector3(...at), away = ({ mesh }: Piece): number => mesh.geometry.boundingBox!.distanceToPoint(point);
    return this.#pieces.filter((piece) => piece.part === part).sort((a, b) => away(a) - away(b))[0];
  }

  #color(piece: Piece, look: RobotLook): void {
    const own = look.colors[piece.part] ?? piece.plain, strokes = look.strokes.filter((stroke) => stroke.part === piece.part && this.#near(stroke.part, touchesOf({ ...stroke, path: stroke.path.slice(0, 6) })[0]!.at) === piece), key = `${own} ${strokes.map(idOf).join()}`;
    if (key === piece.painted) return;
    piece.painted = key;
    if (strokes.length) {
      piece.paint.fill(own);
      for (const stroke of strokes) this.#stroke(piece.paint, stroke, own);
      this.#wearPaint(piece);
    } else {
      if (piece.mesh.material.map) { piece.mesh.material.map = null; piece.mesh.material.needsUpdate = true; }
      piece.mesh.material.color.set(own);
    }
  }
  #stroke(paint: Paint, stroke: RobotStroke, own: string): void { const touches = touchesOf(stroke); touches.forEach((touch, i) => { paint.line(touches[Math.max(0, i - 1)]!.at, touch, stroke.size, stroke.color ?? own); }); }
  #wearPaint({ mesh: { material }, paint }: Piece): void { if (!material.map) material.needsUpdate = true; material.map = paint.texture; material.color.set('white'); }

  /** Dán ngang qua chỗ nối thì mỗi khối giữ phần của mình, khớp gập lại thì sticker cũng gập theo. */
  #stick({ kind, part, at, normal, size, spin }: RobotSticker): (() => void) | null {
    const own = this.#near(part, at)?.mesh, map = stickerTexture(kind), made: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[] = [];
    if (!own || !map) return null;
    const point = own.localToWorld(new THREE.Vector3(...at)), facing = new THREE.Vector3(...normal).transformDirection(own.matrixWorld), pose = new THREE.Object3D();
    pose.up.set(0, 0, 1);
    if (Math.abs(facing.z) > 0.95) pose.up.set(1, 0, 0);
    pose.position.copy(point);
    pose.lookAt(point.clone().add(facing));
    pose.rotateZ(spin);
    for (const { mesh } of this.#pieces) {
      if (mesh !== own && new THREE.Box3().setFromObject(mesh).distanceToPoint(point) > size / 2) continue;
      const decal = new DecalGeometry(mesh, point, pose.rotation, new THREE.Vector3(size, size, size * (mesh === own ? 1.1 : 0.7)));
      if (!keepFacing(decal, facing)) { decal.dispose(); continue; }
      const film = new THREE.Mesh(decal.applyMatrix4(mesh.matrixWorld.clone().invert()), new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, roughness: 0.4 }));
      mesh.add(film);
      made.push(film);
    }
    return () => { for (const film of made) { film.removeFromParent(); film.geometry.dispose(); film.material.dispose(); } };
  }

  /** Tìm đỉnh đầu và mặt trước của thân bằng tia, nên robot nào cũng đội mũ đeo kính được mà không phải đo tay. */
  #placeAnchors(torso: RobotPart): void {
    const box = new THREE.Box3().setFromObject(torso), wide = box.max.y - box.min.y, middle = box.getCenter(new THREE.Vector3()), upright = torso.getWorldQuaternion(new THREE.Quaternion()).invert(), ray = new THREE.Raycaster();
    const cast = (from: THREE.Vector3, toward: THREE.Vector3): THREE.Vector3 | undefined => { ray.set(from, toward); return ray.intersectObject(torso, false)[0]?.point; };
    const eyes = box.max.z - (box.max.z - box.min.z) * 0.3, top = cast(new THREE.Vector3(middle.x, middle.y, box.max.z + 1), new THREE.Vector3(0, 0, -1)) ?? new THREE.Vector3(middle.x, middle.y, box.max.z), face = cast(new THREE.Vector3(box.max.x + 1, middle.y + wide * 0.18, eyes), new THREE.Vector3(-1, 0, 0)) ?? new THREE.Vector3(box.max.x, middle.y, eyes);
    top.z = Math.max(top.z, box.max.z - 0.02);
    face.y = middle.y;
    for (const [anchor, at] of [[this.#anchors.top, top], [this.#anchors.face, face]] as const) { anchor.position.copy(torso.worldToLocal(at.clone())); anchor.quaternion.copy(upright); anchor.scale.setScalar(wide); torso.add(anchor); }
  }
}

/** Chỉ giữ các mặt nhìn về phía dán. Trả về false khi không còn mặt nào. */
function keepFacing(decal: THREE.BufferGeometry, facing: THREE.Vector3): boolean {
  const position = decal.getAttribute('position'), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), keep: number[] = [];
  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i); b.fromBufferAttribute(position, i + 1); c.fromBufferAttribute(position, i + 2);
    if (b.sub(a).cross(c.sub(a)).normalize().dot(facing) > LEAST_FACING) keep.push(i, i + 1, i + 2);
  }
  for (const name of Object.keys(decal.attributes)) { const { array, itemSize } = decal.getAttribute(name); decal.setAttribute(name, new THREE.Float32BufferAttribute(keep.flatMap((i) => Array.from({ length: itemSize }, (_, k) => array[i * itemSize + k]!)), itemSize)); }
  return keep.length > 0;
}
