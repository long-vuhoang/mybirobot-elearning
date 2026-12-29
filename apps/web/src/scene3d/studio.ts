/** Xưởng trang trí: bục, máy quay, và cách tay chạm vào robot. Giữ sẵn cả hai robot nên chuyển qua lại không phải dựng lại.
 *  Hai robot đứng cạnh nhau theo hàng ngang, khung chỉ nhìn thấy một. Đổi robot là cả hàng trượt sang: con này ra khỏi khung, con kia vào giữa. */
import type { RobotLook, RobotName, RobotStroke } from 'contracts';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Bench } from './bench.ts';
import { farEnough, toNumbers, type Touch, type Triple } from './look.ts';

export interface Hit extends Touch { part: string }
export interface Hands {
  /** Chạm vào robot mà không kéo. */
  tap(hit: Hit): void;
  /** Đang cầm cọ thì kéo trên robot là vẽ. null: kéo ở đâu cũng là xoay. */
  brush(): { color: string | null; size: number } | null;
  /** Một lần kéo cọ. Đi qua mấy bộ phận thì có mấy nét. */
  stroke(strokes: RobotStroke[]): void;
  hover(part: string | null): void;
  /** Diễn xong động tác mẫu. */
  rested(): void;
}
/** Kéo ít hơn chừng này, tính bằng px, thì coi là bấm. */
const TAP = 7;
/** Hướng nhìn ban đầu: chếch từ trước mặt sang phải robot, cao hơn một chút. */
const VIEW = new THREE.Vector3(Math.cos(-0.5), Math.sin(-0.5), 0.2).normalize();
/** Sau lần đổi cuối vẫn vẽ thêm chừng này cho máy quay dừng hẳn, rồi nghỉ để đỡ tốn pin. */
const SETTLE_MS = 900, POP_MS = 260, HOME_SECONDS = 0.5, COMPILE_MS = 350;
/** Cả hàng trượt sang mất chừng này. Tiếng slideSound dài đúng bằng vậy. */
const SLIDE_MS = 680;
/** Chỗ đứng của một robot, kèm bục của nó. */
interface Seat { group: THREE.Group; disc: THREE.Mesh }
interface Swap { from: Seat; to: Seat; began: number; /** 1: robot mới vào từ bên phải màn, -1: từ bên trái. */ way: 1 | -1; /** Hai robot đứng cách nhau chừng này, đủ để không bao giờ thấy cả hai lúc đứng yên. */ apart: number; camera: { at: [THREE.Vector3, THREE.Vector3]; target: [THREE.Vector3, THREE.Vector3] } }
const Z = new THREE.Vector3(0, 0, 1);
const lessMotion = (): boolean => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Studio {
  readonly #box: HTMLElement;
  readonly #hands: Hands;
  readonly #renderer: THREE.WebGLRenderer;
  readonly #scene = new THREE.Scene();
  readonly #camera = new THREE.PerspectiveCamera(32, 1, 0.05, 30);
  readonly #controls: OrbitControls;
  readonly #discShape = new THREE.CylinderGeometry(0.5, 0.52, 0.035, 64).rotateX(Math.PI / 2);
  readonly #discSkin = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  readonly #seats: Record<RobotName, Seat> = { biped: this.#newSeat(), arms: this.#newSeat() };
  #swap: Swap | null = null;
  readonly #ray = new THREE.Raycaster();
  readonly #building = new Map<RobotName, Promise<Bench>>();
  readonly #resize: ResizeObserver;
  readonly #themeWatch: MutationObserver;
  readonly #quit = new AbortController();
  #now: Bench | null = null;
  #wanted: RobotName | null = null;
  #showFrom = 0;
  #popFrom = 0;
  #turning = 0;
  #drawUntil = 0;
  #disposed = false;

  constructor(box: HTMLElement, hands: Hands) {
    this.#box = box;
    this.#hands = hands;
    // Tự xin khung vẽ trước, để máy không có WebGL thì báo bằng lỗi chứ không ghi rác ra console.
    const canvas = document.createElement('canvas'), context = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' });
    if (!context) throw new Error('Máy không có WebGL 2');
    this.#renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true });
    this.#renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.#renderer.shadowMap.enabled = true;
    box.append(canvas);
    const sun = new THREE.DirectionalLight('white', 2.3), rim = new THREE.DirectionalLight('white', 0.9);
    sun.position.set(2.4, -1.6, 3.6);
    rim.position.set(-2, 2, 1.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = 0.01;
    Object.assign(sun.shadow.camera, { left: -0.9, right: 0.9, top: 0.9, bottom: -0.9 });
    this.#scene.add(new THREE.HemisphereLight('white', 'slategray', 1.7), sun, rim, ...Object.values(this.#seats).map(({ group }) => group));
    this.#camera.up.copy(Z);
    this.#controls = new OrbitControls(this.#camera, canvas);
    Object.assign(this.#controls, { enablePan: false, minPolarAngle: 0.35, maxPolarAngle: 1.75, enableDamping: true });
    this.#controls.addEventListener('change', () => this.#wake());
    this.#resize = new ResizeObserver(() => { this.#endSwap(); this.#fit(); });
    this.#resize.observe(box);
    this.#themeWatch = new MutationObserver(() => this.#restyle());
    this.#themeWatch.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    this.#restyle();
    this.#listen(canvas);
    this.#renderer.setAnimationLoop(() => this.#tick());
  }

  get shown(): RobotName | null { return this.#now?.name ?? null; }
  /** Đang diễn động tác mẫu. */
  get showing(): boolean { return this.#showFrom > 0; }

  /** Hiện robot này, mặc sẵn đồ. Đang có robot kia thì trượt ngang, robot mới vào từ phía way. Trả về false khi học sinh đã chuyển sang robot khác trong lúc chờ. */
  async show(name: RobotName, look: RobotLook, way: 1 | -1 = 1): Promise<boolean> {
    this.#wanted = name;
    const bench = await this.#ready(name);
    if (this.#disposed || this.#wanted !== name) return false;
    if (bench === this.#now) return true;
    this.#rest();
    this.glow(null);
    this.#endSwap();
    const before = this.#now, from = { at: this.#camera.position.clone(), target: this.#controls.target.clone() }, turns = before && !lessMotion();
    if (before && !turns) this.#hide(before.name);
    this.#now = bench;
    bench.dress(look);
    bench.root.visible = true;
    if (!before) this.#popFrom = performance.now();
    const { min, max } = bench.frame, across = Math.hypot(max.y - min.y, max.x - min.x) / 1.15;
    const seat = this.#seats[name];
    seat.disc.scale.set(across, across, 1);
    seat.disc.visible = true;
    this.#controls.target.set((min.x + max.x) * 0.3, 0, (min.z + max.z) / 2);
    this.#camera.position.copy(this.#controls.target).addScaledVector(VIEW, 1);
    this.#fit();
    if (turns) {
      const old = this.#seats[before.name];
      this.#swap = { from: old, to: seat, began: performance.now(), way, apart: Math.max(from.at.distanceTo(from.target), this.#camera.position.distanceTo(this.#controls.target)) * Math.tan(THREE.MathUtils.degToRad(this.#camera.fov / 2)) * this.#camera.aspect + Math.max(old.disc.scale.x, across) * 0.7, camera: { at: [from.at, this.#camera.position.clone()], target: [from.target, this.#controls.target.clone()] } };
      this.#controls.enabled = false;
      this.#slideTo(0);
      this.#wake();
    }
    return true;
  }

  /** Dựng sẵn robot chưa hiện, gọi lúc máy rảnh. */
  async prepare(name: RobotName, look: RobotLook): Promise<void> {
    const bench = await this.#ready(name), shown = this.#now;
    // Đang trượt thì robot kia vẫn còn trên màn, mà cũng đã dựng xong rồi.
    if (this.#disposed || bench === shown || this.#swap) return;
    bench.dress(look);
    // Không dùng compileAsync: nó còn hỏi thăm chất liệu sau khi học sinh đã đổi robot hay thoát và chất liệu đã bị dọn, rồi ném lỗi ra ngoài.
    // compile chỉ giao việc cho card đồ họa. Chờ một chút cho nó làm xong rồi mới vẽ thử, để không khựng.
    this.#renderer.compile(bench.root, this.#camera, this.#scene);
    await new Promise((done) => { setTimeout(done, COMPILE_MS); });
    if (this.#disposed || bench === this.#now || !this.#now || this.#swap) return;
    for (const texture of bench.textures()) this.#renderer.initTexture(texture);
    // Vẽ thử vào ảnh một điểm để lưới lên card đồ họa. Cả đoạn này nằm trong một nhịp nên không ai thấy hai robot chồng nhau.
    const tiny = new THREE.WebGLRenderTarget(1, 1);
    this.#now.root.visible = false;
    bench.root.visible = true;
    this.#renderer.setRenderTarget(tiny);
    this.#renderer.render(this.#scene, this.#camera);
    this.#renderer.setRenderTarget(null);
    tiny.dispose();
    bench.root.visible = false;
    this.#now.root.visible = true;
  }

  dress(look: RobotLook): void {
    if (!this.#now) return;
    // Chỗ dán và nét vẽ tính theo robot đứng yên ở giữa.
    this.#endSwap();
    // Đang diễn thì đưa về tư thế đứng yên để tính, khung hình kế tiếp lại đúng động tác.
    if (this.showing) this.#now.pose(0);
    this.#now.dress(look);
    this.#wake();
  }
  get parts(): string[] { return this.#now?.parts ?? []; }
  glow(part: string | null): void { this.#now?.glow(part); this.#wake(); }
  spin(radians: number): void { this.#endSwap(); this.#turning += radians; this.#wake(); }
  /** Diễn động tác mẫu một lần, từ đầu tới cuối. Đang diễn thì gọi nữa không bắt đầu lại. */
  perform(): boolean { if (!this.#now || lessMotion()) return false; if (!this.showing) this.#showFrom = performance.now(); this.#wake(); return true; }

  dispose(): void {
    this.#disposed = true;
    this.#quit.abort();
    this.#renderer.setAnimationLoop(null);
    this.#resize.disconnect();
    this.#themeWatch.disconnect();
    this.#controls.dispose();
    for (const job of this.#building.values()) void job.then((bench) => bench.dispose(), () => undefined);
    this.#discShape.dispose();
    this.#discSkin.dispose();
    this.#renderer.dispose();
    this.#renderer.forceContextLoss();
    this.#renderer.domElement.remove();
  }

  #ready(name: RobotName): Promise<Bench> {
    let job = this.#building.get(name);
    if (!job) {
      job = Bench.build(name).then((bench) => { bench.root.visible = false; this.#seats[name].group.add(bench.root); return bench; });
      this.#building.set(name, job);
      // Tải hỏng thì quên đi, để lần sau tải lại.
      job.catch(() => this.#building.delete(name));
    }
    return job;
  }
  #wake(): void { this.#drawUntil = performance.now() + SETTLE_MS; }
  #newSeat(): Seat {
    const group = new THREE.Group(), disc = new THREE.Mesh(this.#discShape, this.#discSkin);
    disc.position.z = -0.019;
    disc.receiveShadow = true;
    disc.visible = false;
    group.add(disc);
    return { group, disc };
  }
  #hide(name: RobotName): void { const { group } = this.#seats[name]; for (const one of group.children) one.visible = false; group.position.set(0, 0, 0); }
  /** Đặt hai robot khi đã trượt được share phần đường, dọc theo chiều ngang của khung nhìn. Robot không xoay. */
  #slideTo(share: number): void {
    const { from, to, way, apart, camera: { at, target } } = this.#swap!, right = new THREE.Vector3(-VIEW.y, VIEW.x, 0).normalize();
    from.group.position.copy(right).multiplyScalar(-way * apart * share);
    to.group.position.copy(right).multiplyScalar(way * apart * (1 - share));
    this.#camera.position.lerpVectors(at[0], at[1], share);
    this.#controls.target.lerpVectors(target[0], target[1], share);
  }
  /** Tới nơi, hoặc học sinh làm việc khác giữa chừng: đưa mọi thứ về đúng chỗ ngay. */
  #endSwap(): void {
    if (!this.#swap) return;
    this.#slideTo(1);
    this.#swap = null;
    this.#hide(this.#now!.name === 'biped' ? 'arms' : 'biped');
    const { group } = this.#seats[this.#now!.name];
    group.position.set(0, 0, 0);
    group.updateMatrixWorld(true);
    this.#controls.enabled = true;
    this.#wake();
  }
  #restyle(): void { this.#discSkin.color.set(getComputedStyle(this.#box).getPropertyValue('--track').trim()); this.#wake(); }
  #rest(): void { if (!this.showing) return; this.#showFrom = 0; this.#now?.pose(0); this.#hands.rested(); }

  #tick(): void {
    const now = performance.now();
    if (this.showing || this.#popFrom || this.#turning || this.#swap) this.#wake();
    if (now > this.#drawUntil) return;
    if (this.#turning) {
      const step = lessMotion() ? this.#turning : Math.sign(this.#turning) * Math.min(Math.abs(this.#turning), 0.09), { target } = this.#controls;
      this.#turning = Math.abs(this.#turning - step) < 1e-3 ? 0 : this.#turning - step;
      this.#camera.position.sub(target).applyAxisAngle(Z, step).add(target);
    }
    if (this.#swap) { const share = (now - this.#swap.began) / SLIDE_MS; if (share >= 1) this.#endSwap(); else this.#slideTo(share * share * (3 - 2 * share)); }
    if (this.#now && this.#popFrom) {
      const share = lessMotion() ? 1 : Math.min(1, (now - this.#popFrom) / POP_MS);
      this.#now.root.scale.setScalar(0.9 + 0.1 * (1 - (1 - share) ** 3));
      if (share === 1) this.#popFrom = 0;
    }
    if (this.#now && this.showing) {
      const { hz, frames } = this.#now.model, at = ((now - this.#showFrom) / 1000) * hz, last = frames.length - 1, home = Math.max(0, Math.min(1, (at - last) / (hz * HOME_SECONDS)));
      // Hết động tác thì nửa giây cuối đưa dần về tư thế đứng, không giật.
      if (home === 1) this.#rest(); else this.#now.pose(Math.min(Math.floor(at), last), at < last ? at % 1 : 0, home * home * (3 - 2 * home));
    }
    this.#controls.update();
    this.#renderer.render(this.#scene, this.#camera);
  }

  /** Lùi máy quay tới khi mọi góc của robot, kể cả chỗ đội mũ, nằm trọn trong khung. */
  #distance(): number {
    if (!this.#now) return 2;
    const { min, max } = this.#now.frame, { target } = this.#controls, camera = this.#camera.clone(), corner = new THREE.Vector3();
    for (let far = 0.5; far < 8; far += 0.05) {
      camera.position.copy(target).addScaledVector(VIEW, far);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      // Phía trên có dòng gợi ý, phía dưới có hàng nút.
      if ([0, 1, 2, 3, 4, 5, 6, 7].every((i) => { corner.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).project(camera); return Math.abs(corner.x) < 0.93 && corner.y < 0.84 && corner.y > -0.9; })) return far;
    }
    return 8;
  }
  #fit(): void {
    const { clientWidth: width, clientHeight: height } = this.#box;
    if (!width || !height) return;
    this.#renderer.setSize(width, height);
    this.#camera.aspect = width / height;
    this.#camera.updateProjectionMatrix();
    const far = this.#distance(), { target } = this.#controls, away = this.#camera.position.clone().sub(target);
    Object.assign(this.#controls, { minDistance: far * 0.35, maxDistance: far * 1.5 });
    if (away.lengthSq() > 0) this.#camera.position.copy(target).add(away.setLength(far));
    this.#wake();
    this.#tick();
  }

  #hit(x: number, y: number): (Hit & { mesh: THREE.Object3D }) | null {
    if (!this.#now || this.#swap) return null;
    const { left, top, width, height } = this.#renderer.domElement.getBoundingClientRect();
    this.#ray.setFromCamera(new THREE.Vector2(((x - left) / width) * 2 - 1, 1 - ((y - top) / height) * 2), this.#camera);
    const [first] = this.#ray.intersectObjects(this.#now.meshes, false);
    return first ? { mesh: first.object, part: this.#now.partOf(first.object), at: first.object.worldToLocal(first.point.clone()).toArray() as Triple, normal: first.face!.normal.toArray() as Triple } : null;
  }

  #listen(canvas: HTMLCanvasElement): void {
    const { signal } = this.#quit;
    let down: { x: number; y: number } | null = null, drawing: { brush: { color: string | null; size: number }; strokes: RobotStroke[]; last: { mesh: THREE.Object3D; at: Triple } | null } | null = null;
    canvas.style.touchAction = 'none';
    const draw = (x: number, y: number): void => {
      const hit = this.#hit(x, y);
      if (!hit || !drawing) return;
      const { brush, strokes, last } = drawing, same = last?.mesh === hit.mesh;
      if (same && !farEnough(last.at, hit.at)) return;
      if (same) strokes.at(-1)!.path.push(...toNumbers(hit)); else strokes.push({ part: hit.part, ...brush, path: toNumbers(hit) });
      this.#now!.draw(hit.mesh, same ? last.at : hit.at, hit, brush.size, brush.color);
      drawing.last = hit;
      this.#wake();
    };
    const finish = (): void => { const strokes = drawing?.strokes; drawing = null; down = null; this.#controls.enabled = true; if (strokes?.length) this.#hands.stroke(strokes); };
    // Bắt trước OrbitControls, để kéo trên robot lúc cầm cọ thì không xoay.
    canvas.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary) return;
      down = { x: event.clientX, y: event.clientY };
      const brush = this.showing ? null : this.#hands.brush();
      if (!brush || !this.#hit(event.clientX, event.clientY)) return;
      this.#controls.enabled = false;
      canvas.setPointerCapture(event.pointerId);
      drawing = { brush, strokes: [], last: null };
      draw(event.clientX, event.clientY);
    }, { capture: true, signal });
    canvas.addEventListener('pointermove', (event) => {
      if (drawing) { const steps = event.getCoalescedEvents?.() ?? []; for (const { clientX, clientY } of steps.length ? steps : [event]) draw(clientX, clientY); }
      else if (!down && event.pointerType === 'mouse') this.#hands.hover(this.#hit(event.clientX, event.clientY)?.part ?? null);
    }, { signal });
    canvas.addEventListener('pointerup', (event) => {
      if (drawing) { finish(); return; }
      const hit = down && Math.hypot(event.clientX - down.x, event.clientY - down.y) < TAP ? this.#hit(event.clientX, event.clientY) : null;
      down = null;
      if (hit) this.#hands.tap({ part: hit.part, at: hit.at, normal: hit.normal });
    }, { signal });
    canvas.addEventListener('pointercancel', finish, { signal });
    canvas.addEventListener('pointerleave', () => { if (!down) this.#hands.hover(null); }, { signal });
  }
}
