/** Khung 3D của Playground: robot mang đồ trang trí, đứng trong cảnh của một trò, hoặc xoay chậm một mình (show). */
import * as THREE from 'three';
import { Bench } from '../../../../apps/web/src/scene3d/index.ts';
import type { Dressing } from '../classmates.ts';
import type { GameId } from '../rules/index.ts';
import { ball, build, discard, paint, type PlaceId, PLACES, WHEELS, wheel } from './scenery.ts';

/** Mô phỏng gửi chỗ đứng mới sau mỗi chừng này. Giữa hai lần thì nối cho mượt. */
const STEP_MS = 20;
/** Mỗi khung hình máy quay đi thêm chừng này quãng còn lại, nên lúc nào cũng đuổi theo êm. */
const EASE = 0.12;
const SPIN = 0.006;
/** Thân robot cách mặt đất chừng này khi đứng, mét. */
const STANDING = 0.355;
/** Hẹp hơn tỉ lệ này thì là điện thoại dựng đứng. */
const TALL = 0.8;
const lessMotion = (): boolean => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Arena {
  readonly #box: HTMLElement;
  readonly #place: PlaceId;
  readonly #finishName: string;
  readonly #renderer: THREE.WebGLRenderer;
  readonly #scene = new THREE.Scene();
  readonly #camera = new THREE.PerspectiveCamera(36, 1, 0.05, 80);
  readonly #sun = new THREE.DirectionalLight('white', 2.6);
  readonly #resize: ResizeObserver;
  /** Vật di chuyển ngoài robot: bánh patin, quả bóng. Tên là tên thân trong mô phỏng. */
  readonly #movers = new Map<string, THREE.Mesh>();
  #scenery: THREE.Group | null = null;
  #bench: Bench | null = null;
  #bodies: readonly string[] = [];
  #from: Float32Array | null = null;
  #to: Float32Array | null = null;
  #came = 0;
  #spin = 0;
  readonly #follow = new THREE.Vector3();
  readonly #aside = new THREE.Vector3();
  /** Chỗ chừa cho bảng nổi, px, và phần đã dời. */
  #room = { right: 0, bottom: 0 };
  readonly #shift = new THREE.Vector2();
  #disposed = false;

  /** Máy không có WebGL thì ném lỗi. */
  constructor(box: HTMLElement, place: PlaceId, finishName = '') {
    this.#box = box; this.#place = place; this.#finishName = finishName;
    const canvas = document.createElement('canvas'), context = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' });
    if (!context) throw new Error('Máy không có WebGL 2');
    this.#renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true });
    this.#renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.#renderer.shadowMap.enabled = true;
    box.append(canvas);
    this.#camera.up.set(0, 0, 1);
    this.#sun.castShadow = true;
    this.#sun.shadow.mapSize.set(1024, 1024);
    this.#sun.shadow.normalBias = 0.01;
    Object.assign(this.#sun.shadow.camera, { left: -1.8, right: 1.8, top: 1.8, bottom: -1.8, far: 12 });
    this.#scene.add(new THREE.HemisphereLight('white', 'slategray', 1.9), this.#sun, this.#sun.target);
    if (place !== 'show') this.#furnish(place);
    this.#resize = new ResizeObserver(() => this.#fit());
    this.#resize.observe(box);
    this.#fit();
    this.#renderer.setAnimationLoop(() => this.#draw());
  }

  /** Mang robot ra, mặc đồ. Gọi lại thì chỉ thay đồ, và chỉ được gọi khi robot còn đứng trên bệ. Trả về false khi khung đã đóng trong lúc chờ. */
  async dress(dressing: Dressing): Promise<boolean> {
    if (!this.#bench) {
      const bench = await Bench.build('biped');
      if (this.#disposed || this.#bench) { bench.dispose(); if (this.#disposed) return false; } else { this.#bench = bench; this.#scene.add(bench.root); }
    }
    this.#bench!.dress(dressing(this.#bench!.parts));
    return true;
  }

  /** Tên các thân trong những lần step sau này. */
  meet(bodies: readonly string[]): void {
    this.#bodies = bodies;
    for (const one of this.#movers.values()) discard(one);
    this.#movers.clear();
    for (const name of bodies) { const one = WHEELS.includes(name) ? wheel() : name === 'ball' ? ball() : null; if (one) { this.#movers.set(name, one); this.#scene.add(one); } }
  }
  step(poses: Float32Array): void { this.#from = this.#to ?? poses; this.#to = poses; this.#came = performance.now(); }
  /** Dựng lại cảnh theo độ khó mới. */
  tune(setting: number): void { if (this.#place !== 'show') this.#furnish(this.#place, setting); }
  /** Vạch đỏ trên thước đứng ở cú nhảy cao nhất. null: xóa. */
  mark(cm: number | null): void {
    const one = this.#scenery?.getObjectByName('mark');
    if (!one) return;
    one.visible = cm !== null && cm > 0;
    if (cm !== null) one.position.z = cm / 100;
  }
  /** Cổng đổi màu khi robot đi ngang. null: trả lại màu đầu. */
  gate(nth: number, hit: boolean | null): void {
    this.#scenery?.traverse((one) => { if (one.name === `gate-${nth}`) ((one as THREE.Mesh).material as THREE.MeshStandardMaterial).color.set(hit === null ? (one.userData.color as string) : hit ? '#2fbf71' : '#9aa5ab'); });
  }
  /** Chừa chỗ cho bảng nổi, để robot không bị che. */
  leaveRoom(right: number, bottom: number): void { this.#room = { right, bottom }; }

  dispose(): void {
    this.#disposed = true;
    this.#renderer.setAnimationLoop(null);
    this.#resize.disconnect();
    this.#bench?.dispose();
    for (const one of this.#movers.values()) discard(one);
    if (this.#scenery) discard(this.#scenery);
    if (this.#scene.background instanceof THREE.Texture) this.#scene.background.dispose();
    this.#renderer.dispose();
    this.#renderer.forceContextLoss();
    this.#renderer.domElement.remove();
  }

  #furnish(game: GameId, setting?: number): void {
    if (this.#scenery) discard(this.#scenery);
    this.#scenery = build(game, this.#finishName, setting);
    this.#scene.add(this.#scenery);
    if (this.#scene.background) return;
    const { sky: [top, bottom] } = PLACES[game];
    this.#scene.background = paint(4, 256, (pen, width, height) => { const fade = pen.createLinearGradient(0, 0, 0, height); fade.addColorStop(0, top); fade.addColorStop(0.62, bottom); pen.fillStyle = fade; pen.fillRect(0, 0, width, height); });
    if (game !== 'gap') this.#scene.fog = new THREE.Fog(bottom, 6, 16);
  }
  #fit(): void {
    const { clientWidth: width, clientHeight: height } = this.#box;
    if (!width || !height) return;
    this.#renderer.setSize(width, height);
    this.#camera.aspect = width / height;
    this.#camera.fov = this.#camera.aspect < TALL ? (this.#place === 'show' ? 40 : 52) : 36;
    this.#draw();
  }
  #draw(): void {
    const { clientWidth: width, clientHeight: height } = this.#box, place = this.#place, tall = this.#camera.aspect < TALL, to = this.#to, now = performance.now();
    if (!width || !height) return;
    if (this.#bench && to && this.#from) {
      const share = Math.min(1, (now - this.#came) / STEP_MS);
      this.#bench.follow(this.#bodies, to, this.#from, share);
      for (const [name, one] of this.#movers) { const k = this.#bodies.indexOf(name) * 7; one.position.fromArray(this.#from, k).lerp(this.#aside.fromArray(to, k), share); one.quaternion.set(to[k + 4]!, to[k + 5]!, to[k + 6]!, to[k + 3]!); }
    }
    // Thân robot là thân đầu tiên. Nhảy cao thì máy quay đứng yên cho dễ thấy robot rời đất bao nhiêu.
    const x = to?.[0] ?? 0, y = to?.[1] ?? 0, [lookX, lookY, lookZ] = PLACES[place].look, look = new THREE.Vector3(place === 'gap' && tall ? 0.32 : lookX, lookY, lookZ), eye = new THREE.Vector3(...PLACES[place].eye);
    if (place === 'race' || place === 'skate' || place === 'terrain' || place === 'ball') this.#follow.lerp(new THREE.Vector3(x, y * 0.4, 0), EASE);
    // Leo dốc phải thấy cả con dốc, nên máy quay chỉ theo một phần.
    if (place === 'slope') this.#follow.lerp(new THREE.Vector3(x * 0.55, 0, 0.6 * Math.max(0, (to?.[2] ?? 0) - STANDING)), EASE);
    if (place === 'gap') this.#follow.lerp(new THREE.Vector3(tall ? x * 0.9 : Math.max(0, x * 0.5), 0, 0), EASE);
    if (place === 'show') { if (!lessMotion()) this.#spin += SPIN; eye.applyAxisAngle(this.#camera.up, this.#spin); }
    // Điện thoại dựng đứng thì lùi ra. Qua khe phải thấy được cả hai bục, leo dốc phải thấy cả con dốc.
    if (tall && place !== 'show') eye.multiplyScalar(place === 'gap' ? 1.85 : place === 'slope' ? 2 : 1.12);
    if (tall && place === 'gap') eye.x -= 0.25;
    this.#camera.position.copy(eye).add(this.#follow);
    this.#camera.lookAt(look.add(this.#follow));
    this.#shift.lerp(new THREE.Vector2(this.#room.right / 2, this.#room.bottom / 2), lessMotion() ? 1 : EASE);
    this.#camera.setViewOffset(width, height, this.#shift.x, this.#shift.y, width, height);
    this.#sun.target.position.copy(this.#follow);
    this.#sun.position.copy(this.#follow).add(new THREE.Vector3(1.4, -1.8, 3.4));
    this.#renderer.render(this.#scene, this.#camera);
  }
}
