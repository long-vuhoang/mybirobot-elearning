/** Khung 3D của phần lắp ráp: thân robot treo trên giá, các khối kéo thả tự do, pin đẩy vào từ sau lưng, giá lùi ra rồi robot rơi xuống sàn theo mô phỏng. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Bench, BARE } from '../../../apps/web/src/scene3d/index.ts';
import { blueprint, type Face } from './blueprint.ts';
import { belongs, type Link, LINKS, PACKS, type Side, VOLTS, type Volts } from './parts.ts';
import { freeSlots, type Slot, SLOTS, type Spot, type Spots } from './rules.ts';

export interface Hands {
  /** Bắt đầu cầm một khối, từ khay hoặc nắm thẳng vào khối trong khung 3D. */
  picked(link: Link): void;
  /** Buông khối ở đâu. null: trả về khay. */
  placed(link: Link, spot: Spot | null): void;
}
/** Chỗ của từng thân khi robot treo trên giá, do mô phỏng tính. */
export interface Rig { bodies: readonly string[]; hang: Float32Array }
export type Stage = 'robot' | 'sim' | 'pictures' | 'print' | 'graphics';
type Triple = [number, number, number];
interface Group { meshes: Bench['meshes']; homes: THREE.Vector3[]; colors: number[]; center: THREE.Vector3; /** Điểm thấp nhất khi ở đúng chỗ, mét. */ low: number; shift: THREE.Vector3 }
interface Tween { began: number; ms: number; run(share: number): void; done(): void }
interface Puff { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>; speed: THREE.Vector3; born: number }

/** Thả cách một chỗ gắn ít hơn chừng này thì khối tự hút vào, mét. */
const SNAP = 0.06, /** Hai chỗ gắn cách nhau ít hơn chừng này trên màn thì coi như mắt không phân biệt được. */ CLOSE_BY = 0.045, /** Khối nằm trên sàn thì hở ra chừng này, mét, để mặt dưới không lẫn vào sàn. */ REST_ABOVE = 0.002;
const Z = new THREE.Vector3(0, 0, 1), TARGET = new THREE.Vector3(0, 0, 0.31);
/** Góc nhìn đầu tiên: chếch từ trước mặt. Lúc lắp pin thì nhìn từ sau lưng. */
const FRONT = new THREE.Vector3(Math.cos(-0.62), Math.sin(-0.62), 0.22).normalize(), BACK = new THREE.Vector3(Math.cos(Math.PI + 0.55), Math.sin(Math.PI + 0.55), 0.34).normalize();
/** Một ô gạch, mét. Phải bằng TILE của simulation-build. */
const TILE = 0.25, FLOOR = 9;
const SETTLE_MS = 700, SIM_MS = 20, PUFF_MS = 1500, RACK_AWAY = 2.6;
const HELD = 0xf6be45, WRONG = 0xe5533d, STEEL = 0x8a98a5, RUBBER = 0x1d2226, FIRE = [0xf08a2c, 0xf6be45, 0x5b6670, 0x8b969e];
const lessMotion = (): boolean => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Nhường trình duyệt một nhịp giữa hai việc nặng, để thanh tải còn chạy. */
const breathe = (): Promise<void> => new Promise((resolve) => { setTimeout(resolve); });
const smooth = (share: number): number => share * share * (3 - 2 * share), speedUp = (share: number): number => share ** 2.4, slowDown = (share: number): number => 1 - (1 - share) ** 2.4;

/** Nhãn trên thân pin: dải màu và số vôn. */
function packLabel(text: string, color: string, ratio: number): THREE.CanvasTexture {
  const paper = document.createElement('canvas'), pen = paper.getContext('2d')!;
  paper.height = 128;
  paper.width = Math.round(128 * ratio);
  pen.fillStyle = color;
  pen.fillRect(0, 0, paper.width, 128);
  pen.fillStyle = 'white';
  pen.font = `800 ${Math.min(96, paper.width / 3)}px "Be Vietnam Pro", sans-serif`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(text, paper.width / 2, 68);
  const map = new THREE.CanvasTexture(paper);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export class Workbench {
  /** Hình từng khối cho khay, và bản vẽ hai mặt. Có sau khi load xong. */
  readonly pictures = {} as Record<Link, string>;
  readonly prints = {} as Record<Face, string>;
  /** Chỉ ở bước lắp vỏ mới kéo được khối trong khung. */
  editable = true;
  readonly #box: HTMLElement;
  readonly #hands: Hands;
  readonly #renderer: THREE.WebGLRenderer;
  readonly #scene = new THREE.Scene();
  readonly #camera = new THREE.PerspectiveCamera(28, 1, 0.1, 30);
  readonly #controls: OrbitControls;
  readonly #sun = new THREE.DirectionalLight('white', 2.4);
  /** Một mặt sàn duy nhất cho mọi cảnh: gạch, bóng và phần mờ dần ra xa nằm chung một lớp, nên không có hai lớp nào giành nhau mà nhấp nháy. */
  readonly #floor = new THREE.Mesh(new THREE.PlaneGeometry(FLOOR, FLOOR), new THREE.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: false }));
  readonly #rack = new THREE.Group();
  readonly #steel = new THREE.MeshStandardMaterial({ color: STEEL, metalness: 0.5, roughness: 0.4, transparent: true });
  readonly #rubber = new THREE.MeshStandardMaterial({ color: RUBBER, roughness: 0.9, transparent: true });
  readonly #wheels: THREE.Group[] = [];
  #wheelRadius = 1;
  readonly #groups = new Map<Slot | 'battery', Group>();
  readonly #tweens = new Map<string, Tween>();
  readonly #resize: ResizeObserver;
  readonly #themeWatch: MutationObserver;
  readonly #quit = new AbortController();
  #bench: Bench | null = null;
  #rig: Rig | null = null;
  #spots: Spots = {};
  #wrong: readonly Link[] = [];
  /** Khối do chính tay học sinh vừa thả trong khung này, chắc chắn đang trong tầm nhìn. */
  readonly #dropped = new Set<Link>();
  #held: { link: Link; group: Group; grip: THREE.Vector3; slot: Slot | null; from: { x: number; y: number }; moved: boolean } | null = null;
  /** Mỗi loại pin một lưới và các nhãn riêng, dựng sẵn lúc tải. */
  readonly #packs = new Map<Volts, { shape: THREE.BufferGeometry; labels: THREE.Mesh[] }>();
  #puffs: Puff[] = [];
  #sim: { from: Float32Array; to: Float32Array; came: number } | null = null;
  #walked = new THREE.Vector2();
  #far = 2;
  #awakeUntil = 0;
  #disposed = false;

  /** Máy không có WebGL thì ném lỗi. */
  constructor(box: HTMLElement, hands: Hands) {
    this.#box = box;
    this.#hands = hands;
    const canvas = document.createElement('canvas'), context = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' });
    if (!context) throw new Error('Máy không có WebGL 2');
    this.#renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true });
    this.#renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.#renderer.shadowMap.enabled = true;
    box.append(canvas);
    const sun = this.#sun, rim = new THREE.DirectionalLight('white', 1);
    rim.position.set(-2, 2, 1.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = 0.01;
    Object.assign(sun.shadow.camera, { left: -1.2, right: 1.2, top: 1.2, bottom: -1.2 });
    this.#floor.receiveShadow = true;
    this.#floor.renderOrder = -1;
    this.#scene.add(new THREE.HemisphereLight('white', 'slategray', 1.8), rim, sun, sun.target, this.#floor, this.#rack);
    this.#camera.up.copy(Z);
    this.#controls = new OrbitControls(this.#camera, canvas);
    Object.assign(this.#controls, { enablePan: false, minPolarAngle: 0.5, maxPolarAngle: 1.5, enableDamping: true });
    this.#controls.addEventListener('change', () => this.#wake());
    this.#resize = new ResizeObserver(() => this.#fit());
    this.#resize.observe(box);
    this.#themeWatch = new MutationObserver(() => this.#restyle());
    this.#themeWatch.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    this.#floorTo(0, 0);
    this.#restyle();
    this.#listen(canvas);
    this.#renderer.setAnimationLoop(() => this.#tick());
  }

  /** Tải và tính sẵn mọi thứ, để lúc lắp không còn chỗ nào phải chờ. Trả về false khi khung đã đóng giữa chừng. */
  async load(rig: Promise<Rig>, progress: (stage: Stage) => void): Promise<boolean> {
    const building = Bench.build('biped');
    building.then(() => progress('robot'), () => undefined);
    rig.then(() => progress('sim'), () => undefined);
    const [bench, hung] = await Promise.all([building, rig]);
    if (this.#disposed) { bench.dispose(); return false; }
    this.#bench = bench;
    this.#rig = hung;
    bench.dress(BARE);
    this.#scene.add(bench.root);
    bench.follow(hung.bodies, hung.hang);
    bench.root.updateMatrixWorld(true);
    for (const slot of SLOTS) { const [side, link] = [slot.startsWith('left') ? 'left' : 'right', slot.replace(/^(left|right)_/, '')] as [Side, Link]; this.#groups.set(slot, this.#gather((name) => belongs(name, side, link))); }
    this.#groups.set('battery', this.#gather((name) => name === 'battery'));
    this.#buildRack();
    this.#buildPacks();
    await breathe();
    for (const face of ['front', 'side'] as const) { if (this.#disposed) return false; this.prints[face] = blueprint(bench.meshes, face, 760, 1000); await breathe(); }
    progress('print');
    for (const link of LINKS) { if (this.#disposed) return false; this.pictures[link] = this.#photograph(link); await breathe(); }
    progress('pictures');
    if (this.#disposed) return false;
    // Đưa mọi lưới và chất liệu lên card đồ họa bằng một lần vẽ có đủ mặt, rồi mới ẩn các khối đi.
    // Không dùng compileAsync: nó còn hỏi thăm chất liệu sau khi học sinh đã thoát và chất liệu đã bị dọn, rồi ném lỗi.
    this.#fit();
    this.#renderer.render(this.#scene, this.#camera);
    for (const group of this.#groups.values()) this.#show(group, false);
    progress('graphics');
    this.#wake();
    return true;
  }

  // ───────────── Lắp vỏ ─────────────
  /** Bày các khối của chân trái đúng như đã thả. right: hiện chân phải tới khối thứ mấy. fly: khối cuối bay vào. */
  arrange(spots: Spots, right: number, fly = false): void {
    this.#spots = spots;
    LINKS.forEach((link, i) => {
      const left = this.#groups.get(`left_${link}`)!, other = this.#groups.get(`right_${link}`)!, spot = spots[link];
      if (this.#held?.link !== link) { this.#show(left, !!spot); if (spot) { left.shift.set(...(spot.at as Triple)); if (!spot.slot && !this.#dropped.has(link)) this.#keepSeen(left); this.#place(left); } }
      this.#show(other, i < right);
      if (fly && i === right - 1) this.#slide(other, `right_${link}`, new THREE.Vector3(0, -0.3, 0.05), new THREE.Vector3(), 420);
    });
    this.#paintGroups();
    this.#wake();
  }
  /** Tô đỏ những khối lắp chưa đúng. */
  accuse(links: readonly Link[]): void { this.#wrong = links; this.#paintGroups(); this.#wake(); }
  /** Cầm một khối từ khay. Khối chỉ hiện ra trong khung khi con trỏ đã vào khung. */
  take(link: Link, clientX: number, clientY: number): void { const group = this.#groups.get(`left_${link}`)!; this.#held = { link, group, grip: new THREE.Vector3(), slot: null, from: { x: clientX, y: clientY }, moved: false }; this.#paintGroups(); }
  drag(clientX: number, clientY: number): void {
    const held = this.#held;
    if (!held || !this.#bench) return;
    if (!held.moved && Math.hypot(clientX - held.from.x, clientY - held.from.y) < 5) return;
    held.moved = true;
    const { group, link } = held, inside = this.#inside(clientX, clientY), at = this.#onGlass(...(inside ? this.#within(clientX, clientY) : [clientX, clientY] as const));
    this.#show(group, inside || !!this.#spots[link]);
    if (!at) return;
    group.shift.copy(at).add(held.grip).sub(group.center);
    // Gần một chỗ gắn thì khối tự hút vào, dù đúng hay sai. Kéo xa ra là lại rời.
    held.slot = inside ? this.#near(group, link) : null;
    if (held.slot) group.shift.copy(this.#groups.get(held.slot)!.center).sub(group.center);
    else this.#ontoFloor(group);
    this.#place(group);
    this.#wake();
  }
  drop(clientX: number, clientY: number): void {
    const held = this.#held;
    if (!held) return;
    this.#held = null;
    this.#paintGroups();
    this.#wake();
    if (!held.moved) { if (!this.#spots[held.link]) this.#show(held.group, false); return; }
    this.#dropped.add(held.link);
    this.#hands.placed(held.link, this.#inside(clientX, clientY) ? { slot: held.slot, at: held.group.shift.toArray() as Triple } : null);
  }
  /** Cho bàn phím: đưa khối sang chỗ gắn còn trống kế tiếp. Hết chỗ thì trả về khay. */
  nudge(link: Link): Spot | null {
    const free = freeSlots(this.#spots, link), now = this.#spots[link]?.slot, next = free[now ? free.indexOf(now) + 1 : 0];
    return next ? { slot: next, at: this.#groups.get(next)!.center.clone().sub(this.#groups.get(`left_${link}`)!.center).toArray() as Triple } : null;
  }

  // ───────────── Pin và giá đỡ ─────────────
  get #battery(): Group { return this.#groups.get('battery')!; }
  /** Quay ra sau lưng, kéo pin cũ ra khỏi màn cho biến mất hẳn, đưa pin mới từ ngoài màn vào, rồi quay về góc nhìn đầu. */
  async loadBattery(volts: Volts): Promise<void> {
    const battery = this.#battery, inside = new THREE.Vector3();
    await this.#look(BACK, 850);
    if (battery.meshes[0]!.visible) {
      await this.#slide(battery, 'battery', inside, this.#beyond(battery), 900, speedUp);
      this.#show(battery, false);
      await this.#wait(350);
    }
    this.#wearPack(volts);
    this.#show(battery, true);
    await this.#slide(battery, 'battery', this.#beyond(battery), inside, 1700, slowDown);
    await this.#wait(250);
    await this.#look(FRONT, 850);
  }
  clearBattery(): void { this.#tweens.delete('battery'); this.#show(this.#battery, false); this.#wake(); }
  /** Giá lùi về sau, càng lúc càng nhanh, mờ dần rồi biến mất. */
  rackAway(): Promise<void> { return this.#tween('rack', 850, (share) => this.#rackAt(speedUp(share))); }
  /** Giá hiện ra từ xa, lao tới rồi chậm dần cho tới khi vào chỗ. */
  rackBack(): Promise<void> { return this.#tween('rack', 850, (share) => this.#rackAt(1 - slowDown(share))); }
  /** Rung nhẹ khi nổ lúc còn trên giá. */
  shake(): Promise<void> { return this.#tween('shake', 420, (share) => { this.#bench!.root.rotation.z = share < 1 ? Math.sin(share * 40) * 0.05 * (1 - share) : 0; }); }
  home(ms = 700): Promise<void> { return this.#look(FRONT, ms); }

  /** Giữa thân robot nằm ở đâu trên màn, để các khối mạch bay vào. */
  torso(): { x: number; y: number } {
    const { left, top, width, height } = this.#renderer.domElement.getBoundingClientRect(), at = this.#battery.center.clone().project(this.#camera);
    return { x: left + ((at.x + 1) / 2) * width, y: top + ((1 - at.y) / 2) * height };
  }

  /** Mô phỏng gửi chỗ đứng mới. */
  follow(poses: Float32Array, moved?: readonly [number, number]): void {
    if (!this.#bench) return;
    if (moved) {
      // Cả thế giới dời chẵn ô gạch cùng một lúc nên trên màn không thấy gì.
      const by = new THREE.Vector3(moved[0], moved[1], 0);
      this.#camera.position.sub(by);
      this.#controls.target.sub(by);
      this.#walked.x -= by.x; this.#walked.y -= by.y;
      this.#floorTo(this.#walked.x, this.#walked.y);
      this.#sim = null;
      void this.home(900);
    }
    this.#sim = { from: this.#sim?.to ?? poses, to: poses, came: performance.now() };
  }
  /** Robot đã treo yên trên giá. now: đưa cả giá lẫn máy quay về chỗ ngay, không diễn. */
  hung(now = false): void {
    if (!this.#bench || !this.#rig) return;
    this.#sim = null;
    if (now) { for (const key of [...this.#tweens.keys()]) { const tween = this.#tweens.get(key)!; this.#tweens.delete(key); tween.done(); } this.#rackAt(0); for (const puff of this.#puffs) this.#sweep(puff); this.#puffs = []; this.#bench.root.rotation.z = 0; }
    this.#bench.follow(this.#rig.bodies, this.#rig.hang);
    for (const group of this.#groups.values()) { group.shift.set(0, 0, 0); this.#place(group); }
    if (now) { this.#aim(FRONT); this.#floorTo(0, 0); }
    this.#wake();
  }
  /** Khói và tia lửa kiểu hoạt hình bung ra từ thân. */
  boom(): void {
    if (lessMotion()) return;
    const born = performance.now();
    for (let i = 0; i < 40; i++) {
      const round = i * 2.4, rise = 0.1 + 0.6 * ((i * 7) % 11) / 11, mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.014 + 0.026 * ((i * 13) % 5) / 5, 1), new THREE.MeshStandardMaterial({ color: FIRE[i % 4]!, emissive: FIRE[i % 4]!, emissiveIntensity: i % 4 < 2 ? 0.5 : 0, roughness: 1, transparent: true }));
      mesh.position.copy(this.#battery.center);
      this.#scene.add(mesh);
      this.#puffs.push({ mesh, speed: new THREE.Vector3(Math.cos(round) * (0.25 + (i % 3) * 0.16), Math.sin(round) * (0.25 + (i % 3) * 0.16), rise), born });
    }
    this.#wake();
  }

  dispose(): void {
    this.#disposed = true;
    this.#quit.abort();
    this.#renderer.setAnimationLoop(null);
    this.#resize.disconnect();
    this.#themeWatch.disconnect();
    this.#controls.dispose();
    for (const puff of this.#puffs) this.#sweep(puff);
    for (const { shape, labels } of this.#packs.values()) { shape.dispose(); for (const label of labels) (label.material as THREE.MeshStandardMaterial).map?.dispose(); }
    this.#bench?.dispose();
    this.#floor.material.map?.dispose();
    this.#floor.material.alphaMap?.dispose();
    this.#scene.traverse((one) => { if (one instanceof THREE.Mesh) { one.geometry.dispose(); (one.material as THREE.Material).dispose(); } });
    this.#renderer.dispose();
    this.#renderer.forceContextLoss();
    this.#renderer.domElement.remove();
  }

  #gather(wanted: (name: string) => boolean): Group {
    const meshes = this.#bench!.meshes.filter((mesh) => wanted(this.#bench!.partOf(mesh))), around = new THREE.Box3();
    for (const mesh of meshes) around.expandByObject(mesh);
    return { meshes, homes: meshes.map(({ position }) => position.clone()), colors: meshes.map(({ material }) => material.color.getHex()), center: around.getCenter(new THREE.Vector3()), low: around.min.z, shift: new THREE.Vector3() };
  }
  #show(group: Group, on: boolean): void { for (const mesh of group.meshes) mesh.visible = on; }
  #place(group: Group): void { group.meshes.forEach((mesh, i) => { mesh.position.copy(group.homes[i]!).add(group.shift); }); }
  /** Khối đang cầm tô vàng, khối sai tô đỏ, động cơ rời giữ màu tối. */
  #paintGroups(): void { for (const link of LINKS) { const group = this.#groups.get(`left_${link}`)!, own = this.#held?.link === link ? HELD : this.#wrong.includes(link) ? WRONG : null; group.meshes.forEach(({ material }, i) => { material.color.set(own !== null && i === 0 ? own : group.colors[i]!); }); } }

  #tween(key: string, ms: number, run: (share: number) => void): Promise<void> {
    this.#tweens.get(key)?.done();
    this.#wake();
    return new Promise((done) => { this.#tweens.set(key, { began: performance.now(), ms: lessMotion() ? 1 : ms, run, done }); });
  }
  #wait(ms: number): Promise<void> { return this.#tween('wait', ms, () => undefined); }
  #slide(group: Group, key: string, from: THREE.Vector3, to: THREE.Vector3, ms: number, pace = smooth): Promise<void> { group.shift.copy(from); this.#place(group); return this.#tween(key, ms, (share) => { group.shift.lerpVectors(from, to, pace(share)); this.#place(group); }); }
  /** Quay máy quanh robot tới hướng mới, theo đường ngắn hơn, giữ nguyên độ cao dần đều. */
  #look(toward: THREE.Vector3, ms: number): Promise<void> {
    const target = this.#controls.target.clone(), start = new THREE.Spherical().setFromVector3(this.#camera.position.clone().sub(target).applyAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)), end = new THREE.Spherical().setFromVector3(toward.clone().multiplyScalar(this.#far).applyAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2));
    const round = Math.atan2(Math.sin(end.theta - start.theta), Math.cos(end.theta - start.theta)), now = new THREE.Spherical();
    this.#controls.enabled = false;
    return this.#tween('camera', ms, (share) => {
      const eased = smooth(share);
      now.set(start.radius + (end.radius - start.radius) * eased, start.phi + (end.phi - start.phi) * eased, start.theta + round * eased);
      this.#controls.target.lerpVectors(target, TARGET, eased);
      this.#camera.position.setFromSpherical(now).applyAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2).add(this.#controls.target);
      this.#walked.set(this.#controls.target.x, this.#controls.target.y);
      this.#floorTo(this.#walked.x, this.#walked.y);
      if (share === 1) this.#controls.enabled = true;
    });
  }
  #aim(toward: THREE.Vector3): void { this.#controls.target.copy(TARGET); this.#camera.position.copy(TARGET).addScaledVector(toward, this.#far); this.#camera.lookAt(TARGET); this.#camera.updateMatrixWorld(); this.#walked.set(0, 0); this.#controls.enabled = true; }

  /** away: 0 là đang giữ robot, 1 là đã khuất hẳn. */
  #rackAt(away: number): void {
    // Giá có bánh nên lăn trên sàn chứ không nhấc lên. Móc tuột khỏi đỉnh thân theo hướng lùi.
    this.#rack.position.x = -RACK_AWAY * away;
    for (const one of this.#wheels) one.rotation.y = this.#rack.position.x / this.#wheelRadius;
    this.#steel.opacity = this.#rubber.opacity = away < 0.35 ? 1 : Math.max(0, 1 - (away - 0.35) / 0.6);
    this.#rack.visible = away < 0.99;
  }
  /** Giá hình cổng: hai cột sau lưng, xà ngang, tay với ra trước và móc giữ đỉnh thân. Chừa giữa hai cột cho pin đi vào.
   *  Chân đế là hai thanh sắt vuông chạy dài ra quá mũi bàn chân robot cho khỏi đổ, dưới có bốn bánh xe. */
  #buildRack(): void {
    const body = new THREE.Box3().setFromObject(this.#bench!.meshes.find((mesh) => this.#bench!.partOf(mesh) === 'base')!), middle = (body.min.x + body.max.x) / 2, back = body.min.x - 0.17, top = body.max.z + 0.07, side = 0.23, square = 0.026, wheel = 0.024, beam = 2 * wheel + 0.012 + square / 2, rear = back - 0.17, front = body.max.x + 0.2;
    const add = (shape: THREE.BufferGeometry, at: Triple, material: THREE.Material = this.#steel, into: THREE.Object3D = this.#rack): THREE.Mesh => { const one = new THREE.Mesh(shape, material); one.position.set(...at); one.castShadow = true; into.add(one); return one; };
    const bar = (a: Triple, b: Triple, thick = 0.011): void => { const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), one = add(new THREE.CylinderGeometry(thick, thick, from.distanceTo(to), 16), [0, 0, 0]); one.position.copy(from).add(to).multiplyScalar(0.5); one.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize()); };
    for (const y of [-side, side]) {
      add(new THREE.BoxGeometry(front - rear, square, square), [(front + rear) / 2, y, beam]);
      bar([back, y, beam], [back, y, top]);
      for (const x of [rear + 0.03, front - 0.03]) {
        add(new THREE.BoxGeometry(0.034, square, 0.012), [x, y, 2 * wheel + 0.006]);
        for (const cheek of [-1, 1]) add(new THREE.BoxGeometry(0.014, 0.003, wheel + 0.008), [x, y + cheek * 0.0115, 1.5 * wheel + 0.002]);
        // Lốp đen, mâm sáng có nan để thấy bánh đang lăn.
        const turning = new THREE.Group();
        turning.position.set(x, y, wheel);
        this.#rack.add(turning);
        add(new THREE.CylinderGeometry(wheel, wheel, 0.016, 28), [0, 0, 0], this.#rubber, turning);
        add(new THREE.CylinderGeometry(wheel * 0.52, wheel * 0.52, 0.019, 20), [0, 0, 0], this.#steel, turning);
        for (const spoke of [0, Math.PI / 2]) add(new THREE.BoxGeometry(wheel * 1.5, 0.018, 0.004), [0, 0, 0], this.#steel, turning).rotation.y = spoke;
        this.#wheels.push(turning);
      }
    }
    // Thanh giằng phía sau nối hai chân đế.
    add(new THREE.BoxGeometry(square, 2 * side, square), [rear + 0.013, 0, beam]);
    bar([back, -side - 0.01, top], [back, side + 0.01, top]);
    bar([back, 0, top], [middle, 0, top]);
    bar([middle, 0, top + 0.004], [middle, 0, body.max.z - 0.02], 0.007);
    this.#wheelRadius = wheel;
  }

  /** Lùi thẳng ra sau lưng bao xa thì khối ra khỏi hẳn khung nhìn. Màn rộng hẹp khác nhau nên phải đo, không ghi số cứng. */
  #beyond(group: Group): THREE.Vector3 {
    this.#camera.updateMatrixWorld();
    const box = new THREE.Box3(), corner = new THREE.Vector3(), eye = this.#camera.matrixWorldInverse;
    for (const mesh of group.meshes) { mesh.geometry.computeBoundingBox(); box.union(mesh.geometry.boundingBox!.clone().applyMatrix4(new THREE.Matrix4().compose(group.homes[0]!, mesh.quaternion, mesh.scale))); }
    for (let away = 0.4; away < 6; away += 0.1) {
      const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { corner.set((i & 1 ? box.max.x : box.min.x) - away, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z); const behind = corner.clone().applyMatrix4(eye).z > -this.#camera.near; return { behind, x: corner.project(this.#camera).x, y: corner.y }; });
      if (corners.every(({ behind }) => behind) || [(c: { x: number }) => c.x < -1, (c: { x: number }) => c.x > 1].some((out) => corners.every((c) => c.behind || out(c)))) return new THREE.Vector3(-away, 0, 0);
    }
    return new THREE.Vector3(-6, 0, 0);
  }
  /** Ba cục pin từ một lưới gốc: co theo cỡ, giữ mặt trước chạm đáy khoang, dán nhãn số vôn ở mặt sau và hai bên. */
  #buildPacks(): void {
    const [mesh] = this.#battery.meshes as [Bench['meshes'][number]], turn = new THREE.Matrix4().makeRotationFromQuaternion(mesh.quaternion), back = turn.clone().invert(), whole = mesh.geometry.clone().applyMatrix4(turn), { min, max } = new THREE.Box3().setFromBufferAttribute(whole.getAttribute('position') as THREE.BufferAttribute), size = max.clone().sub(min);
    for (const volts of VOLTS) {
      const { color, size: [long, wide, high] } = PACKS[volts], shape = whole.clone().translate(-max.x, -(min.y + max.y) / 2, -min.z).scale(long, wide, high).translate(max.x, (min.y + max.y) / 2, min.z), box = new THREE.Box3().setFromBufferAttribute(shape.getAttribute('position') as THREE.BufferAttribute), middle = box.getCenter(new THREE.Vector3()), across = size.y * wide, tall = size.z * high, deep = size.x * long, labels: THREE.Mesh[] = [];
      const stick = (breadth: number, at: THREE.Vector3, facing: THREE.Vector3): void => {
        const label = new THREE.Mesh(new THREE.PlaneGeometry(breadth, tall * 0.5), new THREE.MeshStandardMaterial({ map: packLabel(`${volts} V`, color, breadth / (tall * 0.5)), roughness: 0.6 }));
        label.up.copy(Z);
        label.position.copy(at).addScaledVector(facing, 0.0012);
        label.lookAt(label.position.clone().add(facing));
        label.applyMatrix4(back);
        label.visible = false;
        mesh.add(label);
        labels.push(label);
      };
      stick(across * 0.86, new THREE.Vector3(box.min.x, middle.y, middle.z), new THREE.Vector3(-1, 0, 0));
      for (const side of [-1, 1]) stick(deep * 0.86, new THREE.Vector3(middle.x, side < 0 ? box.min.y : box.max.y, middle.z), new THREE.Vector3(0, side, 0));
      this.#packs.set(volts, { shape: shape.applyMatrix4(back), labels });
    }
    whole.dispose();
    mesh.geometry.dispose();
    this.#wearPack(36);
  }
  #wearPack(volts: Volts): void { this.#battery.meshes[0]!.geometry = this.#packs.get(volts)!.shape; for (const [one, { labels }] of this.#packs) for (const label of labels) label.visible = one === volts; }

  /** Chụp riêng một khối trên nền trong suốt cho khay. */
  #photograph(link: Link): string {
    const group = this.#groups.get(`left_${link}`)!, around = new THREE.Box3(), size = new THREE.Vector3(), camera = new THREE.OrthographicCamera(), shown = this.#scene.children.map((one) => one.visible), parts = this.#bench!.meshes.map((mesh) => mesh.visible);
    for (const mesh of group.meshes) around.expandByObject(mesh);
    around.getSize(size);
    const half = 0.56 * Math.max(size.x, size.y, size.z), ratio = this.#renderer.getPixelRatio();
    Object.assign(camera, { left: -half, right: half, top: half, bottom: -half, near: 0.01, far: 4 });
    camera.updateProjectionMatrix();
    camera.up.copy(Z);
    camera.position.copy(group.center).addScaledVector(new THREE.Vector3(0.9, 0.75, 0.42).normalize(), 1.5);
    camera.lookAt(group.center);
    this.#floor.visible = this.#rack.visible = false;
    for (const mesh of this.#bench!.meshes) mesh.visible = group.meshes.includes(mesh);
    this.#renderer.setPixelRatio(1);
    this.#renderer.setSize(200, 200, false);
    this.#renderer.render(this.#scene, camera);
    const picture = this.#renderer.domElement.toDataURL('image/png');
    this.#scene.children.forEach((one, i) => { one.visible = shown[i]!; });
    this.#bench!.meshes.forEach((mesh, i) => { mesh.visible = parts[i]!; });
    this.#renderer.setPixelRatio(ratio);
    return picture;
  }

  #inside(x: number, y: number): boolean { const { left, top, right, bottom } = this.#renderer.domElement.getBoundingClientRect(); return x >= left && x <= right && y >= top && y <= bottom; }
  #ray(x: number, y: number): THREE.Raycaster { const { left, top, width, height } = this.#renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(((x - left) / width) * 2 - 1, 1 - ((y - top) / height) * 2), this.#camera); return ray; }
  /** Con trỏ ra sát mép thì khối dừng lại trong lề, để lúc nào cũng thấy trọn khối. Lề dưới rộng hơn vì có nút Kiểm tra. */
  #within(x: number, y: number): readonly [number, number] { const { left, top, width, height } = this.#renderer.domElement.getBoundingClientRect(), clamp = THREE.MathUtils.clamp; return [clamp(x, left + 0.1 * width, left + 0.9 * width), clamp(y, top + 0.12 * height, top + 0.78 * height)]; }
  /** Điểm dưới con trỏ, trên một tấm kính đứng giữa robot và đối diện người xem. */
  #onGlass(x: number, y: number): THREE.Vector3 | null { if (!this.#box.clientWidth) return null; return this.#ray(x, y).ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(this.#camera.getWorldDirection(new THREE.Vector3()).negate(), this.#controls.target), new THREE.Vector3()); }
  /** Chỗ gắn còn trống nằm gần khối nhất khi nhìn trên màn. Hai chỗ che nhau thì lấy chỗ gần người xem.
   *  Hai chỗ gắn ở hông chỉ cách nhau vài xăng ti mét, mắt khó phân biệt, nên ở vùng đó ưu tiên chỗ đúng. Thả sang vùng khác vẫn sai như thường. */
  #near(group: Group, link: Link): Slot | null {
    const toward = this.#camera.getWorldDirection(new THREE.Vector3()), here = group.center.clone().add(group.shift), flat = (point: THREE.Vector3): THREE.Vector3 => point.clone().addScaledVector(toward, -point.clone().sub(here).dot(toward));
    const found = freeSlots(this.#spots, link).map((slot) => { const { center } = this.#groups.get(slot)!; return { slot, away: flat(center).distanceTo(here), deep: center.clone().sub(this.#camera.position).dot(toward) }; }).filter(({ away }) => away < SNAP);
    const favor = ({ slot, away }: { slot: Slot; away: number }): number => away - (slot === `left_${link}` ? CLOSE_BY : 0);
    return found.sort((a, b) => (Math.abs(favor(a) - favor(b)) < 0.012 ? a.deep - b.deep : favor(a) - favor(b)))[0]?.slot ?? null;
  }
  /** Khối không được chui qua sàn. Kéo nó dọc theo tia nhìn về phía người xem tới khi vừa chạm sàn, nên trên màn nó vẫn nằm đúng dưới con trỏ. */
  #ontoFloor(group: Group): void {
    const under = REST_ABOVE - group.low - group.shift.z;
    if (under <= 0) return;
    const here = group.center.clone().add(group.shift), toEye = this.#camera.position.clone().sub(here);
    group.shift.addScaledVector(toEye, Math.min(0.8, under / toEye.z));
    group.shift.z = Math.max(group.shift.z, REST_ABOVE - group.low);
  }
  /** Khối thả lơ lửng từ lần trước, có khi trên màn rộng hơn: đưa về trong tầm nhìn và lên khỏi sàn. */
  #keepSeen(group: Group): void {
    const reach = 0.85 * this.#far * Math.tan(THREE.MathUtils.degToRad(this.#camera.fov / 2)) * Math.min(1, this.#camera.aspect), away = group.center.clone().add(group.shift).sub(TARGET);
    if (away.length() > reach) group.shift.copy(away.setLength(reach)).add(TARGET).sub(group.center);
    group.shift.z = Math.max(group.shift.z, REST_ABOVE - group.low);
  }
  #sweep({ mesh }: Puff): void { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); }

  #wake(): void { this.#awakeUntil = performance.now() + SETTLE_MS; }
  #restyle(): void {
    const style = getComputedStyle(this.#box), tile = document.createElement('canvas'), fade = document.createElement('canvas'), pen = tile.getContext('2d')!, brush = fade.getContext('2d')!, { material } = this.#floor;
    tile.width = tile.height = 128;
    pen.fillStyle = style.getPropertyValue('--track').trim();
    pen.fillRect(0, 0, 128, 128);
    pen.globalAlpha = 0.22;
    pen.strokeStyle = style.getPropertyValue('--text-muted').trim();
    pen.lineWidth = 3;
    pen.strokeRect(0, 0, 128, 128);
    fade.width = fade.height = 256;
    const round = brush.createRadialGradient(128, 128, 14, 128, 128, 124);
    round.addColorStop(0, 'white'); round.addColorStop(0.35, 'gray'); round.addColorStop(1, 'black');
    brush.fillStyle = round;
    brush.fillRect(0, 0, 256, 256);
    material.map?.dispose();
    material.alphaMap?.dispose();
    const map = new THREE.CanvasTexture(tile);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(FLOOR / TILE, FLOOR / TILE);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = this.#renderer.capabilities.getMaxAnisotropy();
    Object.assign(material, { map, alphaMap: new THREE.CanvasTexture(fade), needsUpdate: true });
    this.#floorTo(this.#walked.x, this.#walked.y);
    this.#wake();
  }
  /** Sàn và mặt trời đi theo robot. Tấm sàn trôi liên tục còn hoa văn trôi ngược lại đúng bằng ấy, nên gạch đứng yên mà viền mờ không giật từng ô. */
  #floorTo(x: number, y: number): void {
    const { map } = this.#floor.material, part = (value: number): number => ((value / TILE) % 1 + 1) % 1;
    this.#floor.position.set(x, y, 0);
    map?.offset.set(part(x), part(y));
    this.#sun.position.set(x + 2.4, y - 1.6, 3.6);
    this.#sun.target.position.set(x, y, 0);
  }
  #fit(): void {
    const { clientWidth: width, clientHeight: height } = this.#box;
    if (!width || !height) return;
    this.#renderer.setSize(width, height);
    this.#camera.aspect = width / height;
    this.#camera.updateProjectionMatrix();
    // Chừa hai bên để thả khối, và phía trên cho dòng gợi ý.
    const half = Math.tan(THREE.MathUtils.degToRad(this.#camera.fov / 2)), old = this.#far;
    this.#far = Math.max(0.46 / half, 0.42 / (half * this.#camera.aspect));
    Object.assign(this.#controls, { minDistance: this.#far * 0.45, maxDistance: this.#far * 1.5 });
    if (this.#camera.position.lengthSq() < 1e-6) this.#aim(FRONT); else this.#camera.position.sub(this.#controls.target).multiplyScalar(this.#far / old).add(this.#controls.target);
    this.#wake();
    this.#tick();
  }

  #tick(): void {
    const now = performance.now();
    if (this.#sim || this.#puffs.length || this.#tweens.size) this.#wake();
    if (now > this.#awakeUntil) return;
    for (const [key, tween] of [...this.#tweens]) {
      const share = Math.min(1, (now - tween.began) / tween.ms);
      tween.run(share);
      if (share === 1) { if (this.#tweens.get(key) === tween) this.#tweens.delete(key); tween.done(); }
    }
    if (this.#sim && this.#bench && this.#rig) {
      const { from, to, came } = this.#sim;
      this.#bench.follow(this.#rig.bodies, to, from, Math.min(1, (now - came) / SIM_MS));
      if (!this.#tweens.has('camera')) {
        const step = new THREE.Vector3(to[0]! - this.#walked.x, to[1]! - this.#walked.y, 0).multiplyScalar(0.08);
        this.#walked.x += step.x; this.#walked.y += step.y;
        this.#camera.position.add(step);
        this.#controls.target.add(step);
        this.#floorTo(this.#walked.x, this.#walked.y);
      }
    }
    this.#puffs = this.#puffs.filter((puff) => {
      const age = (now - puff.born) / PUFF_MS, seconds = 1 / 60;
      if (age >= 1) { this.#sweep(puff); return false; }
      puff.speed.z -= 0.9 * seconds;
      puff.mesh.position.addScaledVector(puff.speed, seconds);
      puff.mesh.scale.setScalar(1 + 1.6 * age);
      puff.mesh.material.opacity = 1 - age ** 2;
      return true;
    });
    if (!this.#box.clientWidth) return;
    if (!this.#tweens.has('camera')) this.#controls.update(); else this.#camera.lookAt(this.#controls.target);
    this.#renderer.render(this.#scene, this.#camera);
  }

  /** Khối đã thả trong khung 3D thì nắm thẳng vào mà kéo tiếp. Kéo chỗ trống là xoay góc nhìn. */
  #listen(canvas: HTMLCanvasElement): void {
    const { signal } = this.#quit;
    let finger: number | null = null;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary || !this.editable || !this.#bench || this.#held || !LINKS.some((link) => this.#spots[link])) return;
      const mine = LINKS.filter((link) => this.#spots[link]), hit = this.#ray(event.clientX, event.clientY).intersectObjects(this.#bench.meshes.filter(({ visible }) => visible), false)[0], link = hit && mine.find((one) => (this.#groups.get(`left_${one}`)!.meshes as THREE.Object3D[]).includes(hit.object)), at = this.#onGlass(event.clientX, event.clientY);
      if (!link || !at) return;
      this.#controls.enabled = false;
      canvas.setPointerCapture(event.pointerId);
      finger = event.pointerId;
      this.take(link, event.clientX, event.clientY);
      const { group } = this.#held!;
      this.#held!.grip.copy(group.center).add(group.shift).sub(at);
      this.#hands.picked(link);
    }, { capture: true, signal });
    canvas.addEventListener('pointermove', (event) => { if (event.pointerId === finger) this.drag(event.clientX, event.clientY); }, { signal });
    const release = (event: PointerEvent): void => { if (event.pointerId !== finger) return; finger = null; this.#controls.enabled = true; this.drop(event.clientX, event.clientY); };
    canvas.addEventListener('pointerup', release, { signal });
    canvas.addEventListener('pointercancel', release, { signal });
  }
}
