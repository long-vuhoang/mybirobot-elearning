/** Khung 3D của phần lắp ráp: robot trên giá, khối đang cầm tự hút vào chỗ, pin rơi vào thân, và robot chạy theo mô phỏng khi bật điện. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Bench, BARE } from '../../../apps/web/src/scene3d/index.ts';
import { belongs, type Link, LINKS, type Side } from './parts.ts';

export interface Hands { /** Khối đang cầm vừa hút vào chỗ. */ snapped(): void }
interface Group { meshes: Bench['meshes']; homes: THREE.Vector3[]; colors: number[]; center: THREE.Vector3; shift: THREE.Vector3; move: Move | null }
interface Move { from: THREE.Vector3; to: THREE.Vector3; began: number; ms: number; done?(): void }
interface Puff { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>; speed: THREE.Vector3; born: number }

/** Khối cách chỗ của nó ít hơn chừng này thì tự hút vào, mét. Robot cao khoảng nửa mét. */
const SNAP = 0.06;
const VIEW = new THREE.Vector3(Math.cos(-0.62), Math.sin(-0.62), 0.24).normalize();
const SETTLE_MS = 700, SIM_MS = 20, PUFF_MS = 1500;
const HELD = 0xf6be45, GHOST = 0x13899c, STEEL = 0x8a98a5, FIRE = [0xf08a2c, 0xf6be45, 0x5b6670, 0x8b969e];
const Z = new THREE.Vector3(0, 0, 1);
const lessMotion = (): boolean => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;
const keyOf = (side: Side, link: Link): string => `${side}_${link}`;

export class Workbench {
  readonly #box: HTMLElement;
  readonly #hands: Hands;
  readonly #renderer: THREE.WebGLRenderer;
  readonly #scene = new THREE.Scene();
  readonly #camera = new THREE.PerspectiveCamera(28, 1, 0.05, 40);
  readonly #controls: OrbitControls;
  /** Mô phỏng tính theo tọa độ riêng. Dời cả robot để lúc bật điện robot không nhảy sang chỗ khác. */
  readonly #carrier = new THREE.Group();
  readonly #disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.03, 64).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.9 }));
  readonly #grid = new THREE.GridHelper(24, 96).rotateX(Math.PI / 2);
  /** Mặt đất trong suốt, chỉ để hứng bóng khi robot rời bục. */
  readonly #ground = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.ShadowMaterial({ opacity: 0.22 }));
  readonly #sun = new THREE.DirectionalLight('white', 2.4);
  readonly #rack = new THREE.Group();
  readonly #ghost = new THREE.Group();
  readonly #groups = new Map<string, Group>();
  readonly #resize: ResizeObserver;
  readonly #themeWatch: MutationObserver;
  readonly #quit = new AbortController();
  #bench: Bench | null = null;
  #rootHome = new THREE.Vector3();
  #held: { key: string; group: Group; dragging: boolean } | null = null;
  #puffs: Puff[] = [];
  #sim: { bodies: readonly string[]; from: Float32Array; to: Float32Array; came: number } | null = null;
  #walked = new THREE.Vector2();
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
    sun.position.set(2.4, -1.6, 3.6);
    rim.position.set(-2, 2, 1.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = 0.01;
    Object.assign(sun.shadow.camera, { left: -1.2, right: 1.2, top: 1.2, bottom: -1.2 });
    this.#disc.position.z = -0.016;
    this.#disc.receiveShadow = true;
    this.#grid.visible = this.#ground.visible = false;
    this.#ground.receiveShadow = true;
    this.#grid.position.z = -0.002;
    Object.assign(this.#grid.material, { transparent: true, opacity: 0.25 });
    this.#scene.add(new THREE.HemisphereLight('white', 'slategray', 1.8), rim, sun, sun.target, this.#carrier, this.#disc, this.#grid, this.#ground, this.#rack, this.#ghost);
    this.#camera.up.copy(Z);
    this.#controls = new OrbitControls(this.#camera, canvas);
    Object.assign(this.#controls, { enablePan: false, minPolarAngle: 0.5, maxPolarAngle: 1.62, enableDamping: true });
    this.#controls.addEventListener('change', () => this.#wake());
    this.#resize = new ResizeObserver(() => this.#fit());
    this.#resize.observe(box);
    this.#themeWatch = new MutationObserver(() => this.#restyle());
    this.#themeWatch.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    this.#restyle();
    this.#listen(canvas);
    this.#renderer.setAnimationLoop(() => this.#tick());
  }

  /** Trả về false khi khung đã đóng trong lúc chờ tải. */
  async open(): Promise<boolean> {
    const bench = await Bench.build('biped');
    if (this.#disposed) { bench.dispose(); return false; }
    this.#bench = bench;
    bench.dress(BARE);
    this.#rootHome.copy(bench.root.position);
    this.#carrier.add(bench.root);
    for (const side of ['left', 'right'] as const) for (const link of LINKS) this.#groups.set(keyOf(side, link), this.#gather((name) => belongs(name, side, link)));
    this.#groups.set('battery', this.#gather((name) => name === 'battery'));
    this.#buildRack();
    this.#home();
    return true;
  }
  /** Các lưới của robot, để vẽ bản vẽ. */
  get bench(): Bench { return this.#bench!; }

  /** Hiện đúng số khối đã lắp ở mỗi chân, đếm từ hông xuống. fly: khối cuối bay vào chứ không hiện ra ngay. */
  shell(left: number, right: number, fly?: Side): void {
    for (const [side, count] of [['left', left], ['right', right]] as const) LINKS.forEach((link, i) => {
      const key = keyOf(side, link), group = this.#groups.get(key)!;
      if (this.#held?.key === key) return;
      this.#show(group, i < count);
      if (fly === side && i === count - 1) { group.shift.set(0.02, side === 'left' ? 0.3 : -0.3, 0.06); this.#go(group, new THREE.Vector3(), 420); }
    });
    this.#wake();
  }
  /** Cầm một khối của chân trái: khối chờ bên cạnh robot. ready: khối trước nó đã có, nên hiện viền xanh ở chỗ cần lắp. null: bỏ xuống. */
  hold(link: Link | null, ready = false): void {
    if (this.#held) { const { group } = this.#held; this.#tint(group, false); this.#show(group, false); group.shift.set(0, 0, 0); group.move = null; this.#place(group); this.#held = null; }
    this.#clearGhost();
    this.#wake();
    if (!link) return;
    const key = keyOf('left', link), group = this.#groups.get(key)!;
    this.#held = { key, group, dragging: false };
    this.#tint(group, true);
    this.#show(group, true);
    group.shift.copy(this.#waiting(group));
    this.#place(group);
    if (ready) this.#makeGhost(group);
  }
  /** Khối đang cầm chạy theo ngón tay. */
  drag(clientX: number, clientY: number): void {
    const held = this.#held;
    if (!held) return;
    const { left, top, width, height } = this.#renderer.domElement.getBoundingClientRect(), { group } = held;
    if (!width || !height) return;
    held.dragging = true;
    group.move = null;
    // Kéo trên một mặt phẳng đi qua chỗ của khối và đối diện người xem, nên nhìn từ hướng nào cũng lắp vào được.
    const ray = new THREE.Raycaster(), center = group.center.clone().add(this.#rootHome), plane = new THREE.Plane().setFromNormalAndCoplanarPoint(this.#camera.getWorldDirection(new THREE.Vector3()).negate(), center), point = new THREE.Vector3();
    ray.setFromCamera(new THREE.Vector2(((clientX - left) / width) * 2 - 1, 1 - ((clientY - top) / height) * 2), this.#camera);
    if (!ray.ray.intersectPlane(plane, point)) return;
    group.shift.copy(point).sub(center);
    this.#place(group);
    this.#wake();
    if (this.#ghost.children.length && group.shift.length() < SNAP) this.attach();
  }
  /** Buông tay khi chưa tới chỗ: khối trôi về bên cạnh robot. */
  drop(): void { const held = this.#held; if (!held?.dragging) return; held.dragging = false; this.#go(held.group, this.#waiting(held.group), 260); }
  /** Hút khối đang cầm vào chỗ. Dùng cả cho bàn phím. */
  attach(): void {
    const held = this.#held;
    if (!held) return;
    this.#held = null;
    this.#clearGhost();
    this.#tint(held.group, false);
    this.#go(held.group, new THREE.Vector3(), 170);
    this.#hands.snapped();
  }

  /** Pin rơi vào thân từ phía trên, hoặc lấy ra. */
  battery(on: boolean): void { const group = this.#groups.get('battery')!; if (on && !group.meshes[0]!.visible) { group.shift.set(0, 0, 0.35); this.#show(group, true); this.#go(group, new THREE.Vector3(), 420); } else if (!on) this.#show(group, false); this.#wake(); }
  /** Giữa thân robot nằm ở đâu trên màn, để các khối mạch bay vào. */
  torso(): { x: number; y: number } {
    const { left, top, width, height } = this.#renderer.domElement.getBoundingClientRect(), at = this.#groups.get('battery')!.center.clone().add(this.#rootHome).project(this.#camera);
    return { x: left + ((at.x + 1) / 2) * width, y: top + ((1 - at.y) / 2) * height };
  }

  /** Mô phỏng gửi chỗ đứng mới. Lần đầu thì cất giá đỡ, robot tự lo lấy thân mình. */
  follow(bodies: readonly string[], poses: Float32Array): void {
    if (!this.#bench) return;
    const first = !this.#sim;
    this.#sim = { bodies, from: this.#sim?.to ?? poses, to: poses, came: performance.now() };
    if (!first) return;
    this.#rack.visible = this.#disc.visible = false;
    this.#grid.visible = this.#ground.visible = true;
    for (const group of this.#groups.values()) group.move = null;
    this.#bench.follow(bodies, poses);
    // Chỗ của pin trong mô phỏng trùng với chỗ của nó trên giá.
    this.#carrier.position.set(0, 0, 0);
    const battery = this.#groups.get('battery')!, now = new THREE.Box3().setFromObject(battery.meshes[0]!).getCenter(new THREE.Vector3()), was = battery.center.clone().add(this.#rootHome);
    this.#carrier.position.set(was.x - now.x, was.y - now.y, 0);
  }
  /** Đưa robot về giá, giữ các khối đã lắp. */
  rest(): void {
    if (!this.#bench) return;
    this.#sim = null;
    this.#carrier.position.set(0, 0, 0);
    this.#bench.root.position.copy(this.#rootHome);
    this.#bench.pose(0);
    for (const puff of this.#puffs) this.#sweep(puff);
    this.#puffs = [];
    this.#rack.visible = this.#disc.visible = true;
    this.#grid.visible = this.#ground.visible = false;
    const back = new THREE.Vector3(this.#walked.x, this.#walked.y, 0);
    this.#camera.position.sub(back);
    this.#controls.target.sub(back);
    this.#walked.set(0, 0);
    this.#floorTo(0, 0);
    this.#wake();
  }
  /** Khói và tia lửa kiểu hoạt hình bung ra từ thân. */
  boom(): void {
    if (lessMotion()) return;
    const from = this.#groups.get('battery')!.center.clone().add(this.#rootHome), born = performance.now();
    for (let i = 0; i < 40; i++) {
      const round = i * 2.4, rise = 0.1 + 0.6 * ((i * 7) % 11) / 11, mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.014 + 0.026 * ((i * 13) % 5) / 5, 1), new THREE.MeshStandardMaterial({ color: FIRE[i % 4]!, emissive: FIRE[i % 4]!, emissiveIntensity: i % 4 < 2 ? 0.5 : 0, roughness: 1, transparent: true }));
      mesh.position.copy(from);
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
    this.#clearGhost();
    for (const puff of this.#puffs) this.#sweep(puff);
    this.#bench?.dispose();
    this.#scene.traverse((one) => { if (one instanceof THREE.Mesh || one instanceof THREE.LineSegments) { one.geometry.dispose(); (one.material as THREE.Material).dispose(); } });
    this.#renderer.dispose();
    this.#renderer.forceContextLoss();
    this.#renderer.domElement.remove();
  }

  #gather(wanted: (name: string) => boolean): Group {
    const meshes = this.#bench!.meshes.filter((mesh) => wanted(this.#bench!.partOf(mesh))), around = new THREE.Box3();
    for (const mesh of meshes) around.expandByObject(mesh);
    const group: Group = { meshes, homes: meshes.map(({ position }) => position.clone()), colors: meshes.map(({ material }) => material.color.getHex()), center: around.getCenter(new THREE.Vector3()).sub(this.#rootHome), shift: new THREE.Vector3(), move: null };
    this.#show(group, false);
    return group;
  }
  #show(group: Group, on: boolean): void { for (const mesh of group.meshes) mesh.visible = on; }
  #place(group: Group): void { group.meshes.forEach((mesh, i) => { mesh.position.copy(group.homes[i]!).add(group.shift); }); }
  /** Khối đang cầm tô vàng, động cơ giữ màu tối. */
  #tint(group: Group, on: boolean): void { group.meshes.forEach(({ material }, i) => { material.color.set(on && i === 0 ? HELD : group.colors[i]!); }); }
  #go(group: Group, to: THREE.Vector3, ms: number, done?: () => void): void { group.move = { from: group.shift.clone(), to, began: performance.now(), ms: lessMotion() ? 1 : ms, done }; this.#wake(); }
  /** Chỗ chờ: bên phải robot theo hướng đang nhìn. */
  #waiting(group: Group): THREE.Vector3 { const right = new THREE.Vector3().setFromMatrixColumn(this.#camera.matrixWorld, 0).normalize(), center = group.center.clone().add(this.#rootHome), middle = this.#controls.target; return right.multiplyScalar(0.27 - center.clone().sub(middle).dot(right)).add(new THREE.Vector3(0, 0, (middle.z - center.z) * 0.35)); }
  #makeGhost(group: Group): void {
    group.meshes.forEach((mesh, i) => {
      const ghost = new THREE.Mesh(mesh.geometry, new THREE.MeshStandardMaterial({ color: GHOST, transparent: true, opacity: 0.22, depthWrite: false })), line = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 38), new THREE.LineBasicMaterial({ color: GHOST }));
      for (const one of [ghost, line]) { one.position.copy(group.homes[i]!).add(this.#rootHome); one.quaternion.copy(mesh.quaternion); this.#ghost.add(one); }
    });
  }
  /** Lưới của bóng mượn của robot, chỉ dọn phần dựng riêng. */
  #clearGhost(): void { for (const one of [...this.#ghost.children]) { if (one instanceof THREE.LineSegments) one.geometry.dispose(); ((one as THREE.Mesh).material as THREE.Material).dispose(); one.removeFromParent(); } }
  #sweep({ mesh }: Puff): void { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); }
  #buildRack(): void {
    const { min } = this.#bench!.frame, body = new THREE.Box3().setFromObject(this.#bench!.meshes.find((mesh) => this.#bench!.partOf(mesh) === 'base')!), steel = new THREE.MeshStandardMaterial({ color: STEEL, metalness: 0.5, roughness: 0.4 }), middle = (body.min.x + body.max.x) / 2, back = min.x - 0.13, top = body.max.z + 0.07;
    const bar = (a: THREE.Vector3, b: THREE.Vector3): void => { const one = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, a.distanceTo(b), 16), steel); one.position.copy(a).add(b).multiplyScalar(0.5); one.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); one.castShadow = true; this.#rack.add(one); };
    const corner = new THREE.Vector3(back, 0, top), hook = new THREE.Vector3(middle, 0, top);
    bar(new THREE.Vector3(back, 0, 0), corner);
    bar(corner, hook);
    bar(hook, new THREE.Vector3(middle, 0, body.max.z - 0.05));
  }

  #wake(): void { this.#awakeUntil = performance.now() + SETTLE_MS; }
  #restyle(): void { this.#disc.material.color.set(getComputedStyle(this.#box).getPropertyValue('--track').trim()); this.#wake(); }
  #home(): void {
    if (!this.#bench) return;
    const { min, max } = this.#bench.frame, target = this.#controls.target.set(0, 0, 0.27);
    // Chừa hai bên cho khối đang chờ, và phía trên cho dòng gợi ý.
    const wide = Math.max(max.y - min.y, 0.42) / 2 + 0.2, high = 0.41, half = Math.tan(THREE.MathUtils.degToRad(this.#camera.fov / 2)), far = Math.max(high / half, wide / (half * this.#camera.aspect));
    this.#camera.position.copy(target).addScaledVector(VIEW, far);
    Object.assign(this.#controls, { minDistance: far * 0.45, maxDistance: far * 1.5 });
    this.#camera.updateMatrixWorld();
    this.#walked.set(0, 0);
    this.#wake();
  }
  #fit(): void {
    const { clientWidth: width, clientHeight: height } = this.#box;
    if (!width || !height) return;
    this.#renderer.setSize(width, height);
    this.#camera.aspect = width / height;
    this.#camera.updateProjectionMatrix();
    this.#home();
    this.#tick();
  }

  #tick(): void {
    const now = performance.now();
    if (this.#sim || this.#puffs.length || [...this.#groups.values()].some(({ move }) => move)) this.#wake();
    if (now > this.#awakeUntil || !this.#box.clientWidth) return;
    for (const group of this.#groups.values()) {
      const { move } = group;
      if (!move) continue;
      const share = Math.min(1, (now - move.began) / move.ms);
      group.shift.lerpVectors(move.from, move.to, 1 - (1 - share) ** 3);
      this.#place(group);
      if (share === 1) { group.move = null; move.done?.(); }
    }
    if (this.#sim && this.#bench) {
      const { bodies, from, to, came } = this.#sim;
      this.#bench.follow(bodies, to, from, Math.min(1, (now - came) / SIM_MS));
      const step = new THREE.Vector3(to[0]! - this.#walked.x, to[1]! - this.#walked.y, 0).multiplyScalar(0.08);
      this.#walked.x += step.x; this.#walked.y += step.y;
      this.#camera.position.add(step);
      this.#controls.target.add(step);
      this.#floorTo(this.#walked.x, this.#walked.y);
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
    this.#controls.update();
    this.#renderer.render(this.#scene, this.#camera);
  }

  /** Mặt đất và mặt trời đi theo robot. Lưới kẻ nhảy từng ô nên trông như đứng yên. */
  #floorTo(x: number, y: number): void { this.#ground.position.set(x, y, -0.001); this.#grid.position.set(Math.round(x * 4) / 4, Math.round(y * 4) / 4, -0.002); this.#sun.position.set(x + 2.4, y - 1.6, 3.6); this.#sun.target.position.set(x, y, 0); }

  /** Nắm thẳng vào khối đang chờ trong khung 3D cũng kéo được. */
  #listen(canvas: HTMLCanvasElement): void {
    const { signal } = this.#quit, ray = new THREE.Raycaster();
    let finger: number | null = null;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary || !this.#held) return;
      const { left, top, width, height } = canvas.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((event.clientX - left) / width) * 2 - 1, 1 - ((event.clientY - top) / height) * 2), this.#camera);
      if (!ray.intersectObjects(this.#held.group.meshes, false).length) return;
      this.#controls.enabled = false;
      canvas.setPointerCapture(event.pointerId);
      finger = event.pointerId;
    }, { capture: true, signal });
    canvas.addEventListener('pointermove', (event) => { if (event.pointerId === finger) this.drag(event.clientX, event.clientY); }, { signal });
    const release = (event: PointerEvent): void => { if (event.pointerId !== finger) return; finger = null; this.#controls.enabled = true; this.drop(); };
    canvas.addEventListener('pointerup', release, { signal });
    canvas.addEventListener('pointercancel', release, { signal });
  }
}
