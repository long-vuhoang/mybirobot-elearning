/** Khung 3D bằng three.js. Không biết gì về vật lý hay bài học, chỉ vẽ những gì mô phỏng gửi sang. */
import type { PoseFrame, Scene, Shape } from 'mybirobot-sdk';
import * as THREE from 'three';
import { PoseBuffer } from 'viewer-adapter';
import { RobotView } from 'viewer-adapter/three';
import { PALETTE, POLE, TRAIL } from './palette.ts';
import { ViewCube } from './viewCube.ts';

const CAMERA = {
  biped: { target: [0, 0.1, 0.2], away: [1.2, -1.68, 0.68] },
  arms: { target: [0.14, 0, 1.08], away: [1.2, -0.86, 0.72] },
} as const;
/** Vùng robot tay dùng tới, đo khi chạy lời giải của năm bài: hai tay giơ cao lúc vẫy, và phần bàn đặt vật. */
const ARMS_REACH = [[0, -0.45, 1.5], [0, 0.45, 1.5], [0.45, -0.4, 0.75], [0.45, 0.4, 0.75]] as const;
/** Điểm nhìn nằm ở phần này của đoạn từ robot tới cờ. */
const GOAL_SHARE = 0.45;
/** Sau khung hình cuối vẫn vẽ thêm một lúc cho nội suy và camera dừng hẳn, rồi nghỉ để đỡ tốn pin. */
const SETTLE_MS = 1500;
const TRAIL_POINTS = 4000, TRAIL_STEP = 0.01;
/** Hình thứ hai trong mô hình robot chân là thân, hình đầu là sàn. */
const TORSO = 7;

/** Lưới sàn ô nửa mét. Mỗi cạnh ô là một đoạn riêng: sương mù tính theo hai đầu đoạn, nên kẻ một đường dài thì cả đường mờ mất. */
function gridGeometry(): THREE.BufferGeometry {
  const cell = 0.5, half = 32, points: number[] = [];
  for (let i = -half; i <= half; i++) for (let j = -half; j < half; j++) points.push(i * cell, j * cell, 0.001, i * cell, (j + 1) * cell, 0.001, j * cell, i * cell, 0.001, (j + 1) * cell, i * cell, 0.001);
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
}

export class Scene3d {
  readonly #container: HTMLElement;
  readonly #renderer: THREE.WebGLRenderer;
  readonly #scene = new THREE.Scene();
  readonly #camera = new THREE.PerspectiveCamera(40, 1, 0.05, 60);
  /** Điểm camera nhìn vào. */
  readonly #target = new THREE.Vector3();
  /** Từ điểm nhìn tới camera lúc mở cảnh, để trở về. */
  readonly #away = new THREE.Vector3(1, -1, 1);
  readonly #cube: ViewCube;
  #cubeColors = { face: '', edge: '' };
  readonly #robot = new RobotView();
  readonly #poses = new PoseBuffer();
  readonly #grid = new THREE.LineSegments(gridGeometry(), new THREE.LineBasicMaterial());
  readonly #floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial());
  readonly #light = new THREE.HemisphereLight();
  readonly #sun = new THREE.DirectionalLight(0xffffff, 2.4);
  readonly #flag = new THREE.Group();
  readonly #cloth = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide });
  readonly #disc = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.14, depthWrite: false });
  readonly #ring = new THREE.MeshBasicMaterial();
  readonly #trail = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: TRAIL }));
  readonly #resize: ResizeObserver;
  /** Màu đọc từ biến CSS, nên phải chờ trang đổi nền xong rồi mới tô lại. */
  readonly #themeWatch = new MutationObserver(() => this.#restyle());
  readonly #followed = new THREE.Vector3();
  readonly #onFps: ((fps: number) => void) | undefined;
  #shapes: readonly Shape[] = [];
  /** Camera đi theo robot bao nhiêu phần: 0 là đứng yên, 1 là bám sát. */
  #follow = 0;
  #trailLength = 0;
  #drawUntil = 0;
  #frames = 0;
  #countedFrom = 0;

  constructor(container: HTMLElement, /** Chỗ đặt khối xoay góc nhìn. */ cube: HTMLElement, onFps?: (fps: number) => void) {
    this.#container = container;
    this.#onFps = onFps;
    // Tự xin khung vẽ trước, để máy không có WebGL thì báo bằng lỗi chứ không ghi rác ra console.
    const canvas = document.createElement('canvas'), context = canvas.getContext('webgl2', { antialias: true, powerPreference: 'low-power' });
    if (!context) throw new Error('Máy không có WebGL 2');
    this.#renderer = new THREE.WebGLRenderer({ canvas, context });
    this.#renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.#renderer.shadowMap.enabled = true;
    container.append(this.#renderer.domElement);

    this.#sun.position.set(1.5, -2, 4);
    this.#sun.castShadow = true;
    this.#sun.shadow.mapSize.set(1024, 1024);
    this.#sun.shadow.normalBias = 0.01;
    Object.assign(this.#sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 });
    this.#floor.receiveShadow = true;
    this.#trail.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL_POINTS * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.#trail.frustumCulled = false;
    this.#buildFlag();
    this.#scene.add(this.#light, this.#sun, this.#sun.target, this.#grid, this.#floor, this.#robot.group, this.#flag, this.#trail);

    this.#camera.up.set(0, 0, 1);
    this.#cube = new ViewCube(cube, { turn: (around, over) => this.#turn(around, over), home: () => this.#home() });
    this.#resize = new ResizeObserver(() => this.#fit());
    this.#resize.observe(container);
    this.#themeWatch.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    this.#restyle();
    this.#renderer.setAnimationLoop(() => this.#tick());
  }

  show(scene: Scene, shapes: readonly Shape[]): void {
    this.#poses.clear();
    this.#robot.setShapes(shapes);
    this.#shapes = shapes;
    this.#flag.visible = scene.goal !== undefined;
    if (scene.goal) {
      this.#flag.position.set(scene.goal.x, scene.goal.y, 0.002);
      for (const child of this.#flag.children) if (child.name === 'zone') child.scale.set(scene.goal.radius, scene.goal.radius, 1);
    }
    // Có cờ thì bám điểm giữa robot và cờ, để lúc nào cũng thấy cả hai.
    this.#follow = scene.robot !== 'biped' || scene.suspended ? 0 : scene.goal ? 1 - GOAL_SHARE : 1;
    this.#frame(scene);
    this.#followed.set(0, 0, 0);
    this.clearTrail();
    this.#restyle();
  }

  push(frame: PoseFrame): void {
    this.#poses.push(frame, performance.now());
    if (this.#follow) this.#leaveTrail(frame.poses[TORSO]!, frame.poses[TORSO + 1]!);
    this.#wake();
  }

  clearTrail(): void { this.#trailLength = 0; this.#trail.geometry.setDrawRange(0, 0); this.#wake(); }

  dispose(): void {
    this.#renderer.setAnimationLoop(null);
    this.#resize.disconnect();
    this.#themeWatch.disconnect();
    this.#cube.dispose();
    this.#robot.dispose();
    this.#scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh || object instanceof THREE.Line)) return;
      object.geometry.dispose();
      for (const material of [object.material].flat() as THREE.Material[]) material.dispose();
    });
    this.#sun.dispose();
    this.#renderer.dispose();
    // Trình duyệt chỉ cho mở ít khung WebGL cùng lúc, nên trả lại ngay, không chờ dọn rác.
    this.#renderer.forceContextLoss();
    this.#renderer.domElement.remove();
  }

  #wake(): void { this.#drawUntil = performance.now() + SETTLE_MS; }

  #tick(): void {
    const now = performance.now();
    if (now > this.#drawUntil) { this.#countedFrom = 0; return; }
    const poses = this.#poses.sample(now);
    if (poses) {
      this.#robot.applyPoses(poses);
      if (this.#follow) this.#followRobot(poses[TORSO]!, poses[TORSO + 1]!);
    }
    this.#renderer.render(this.#scene, this.#camera);
    this.#cube.draw(this.#camera, this.#cubeColors);
    this.#count(now);
  }

  #count(now: number): void {
    if (!this.#countedFrom) { this.#countedFrom = now; this.#frames = 0; return; }
    this.#frames++;
    if (now - this.#countedFrom < 1000) return;
    this.#onFps?.(Math.round((this.#frames * 1000) / (now - this.#countedFrom)));
    this.#countedFrom = now;
    this.#frames = 0;
  }

  /** Nhìn vào khoảng giữa robot và cờ, hoặc giữa hai tay và bàn, rồi lùi dần tới khi thấy trọn, dù khung rộng hay hẹp. */
  #frame({ robot, goal }: Scene): void {
    const away = new THREE.Vector3().fromArray(CAMERA[robot].away), target = this.#target.fromArray(CAMERA[robot].target);
    if (goal) target.set(goal.x * GOAL_SHARE, goal.y * GOAL_SHARE, target.z);
    const seen: readonly (readonly [number, number, number])[] = robot === 'arms' ? ARMS_REACH : goal ? [[-0.25, -0.25, 0], [0.25, 0.25, 0.6], [goal.x - goal.radius, goal.y, 0], [goal.x + goal.radius, goal.y, 0], [goal.x, goal.y - goal.radius, 0], [goal.x, goal.y + goal.radius, 0], [goal.x + 0.2, goal.y, 0.6]] : [];
    for (let step = 0; step < 40; step++) {
      this.#camera.position.copy(target).add(away);
      this.#camera.lookAt(target);
      this.#camera.updateMatrixWorld();
      // Nửa dưới khung có hàng nút nên chừa nhiều hơn.
      if (seen.every((point) => { const { x, y } = new THREE.Vector3(...point).project(this.#camera); return Math.abs(x) < 0.92 && y < 0.9 && y > -0.72; })) break;
      away.multiplyScalar(1.05);
    }
    this.#away.copy(away);
  }

  #followRobot(x: number, y: number): void {
    const moved = new THREE.Vector3(x, y, 0).multiplyScalar(this.#follow).sub(this.#followed).multiplyScalar(0.05);
    this.#followed.add(moved);
    this.#camera.position.add(moved);
    this.#target.add(moved);
    // Bóng chỉ tính trong một ô quanh robot, nên đèn cũng phải đi theo.
    this.#sun.position.add(moved);
    this.#sun.target.position.add(moved);
    this.#camera.lookAt(this.#target);
  }

  /** Xoay quanh điểm nhìn. around: quanh trục đứng, over: lên xuống, đều là phần của một vòng. Không cho chui xuống dưới sàn hay lật qua đỉnh. */
  #turn(around: number, over: number): void {
    const away = this.#camera.position.clone().sub(this.#target), far = away.length(), height = THREE.MathUtils.clamp(Math.acos(away.z / far) - over * 2 * Math.PI, 0.15, Math.PI / 2 - 0.03), side = Math.atan2(away.y, away.x) - around * 2 * Math.PI;
    this.#camera.position.set(Math.sin(height) * Math.cos(side), Math.sin(height) * Math.sin(side), Math.cos(height)).multiplyScalar(far).add(this.#target);
    this.#camera.lookAt(this.#target);
    this.#wake();
  }
  /** Lại gần hoặc lùi ra. */
  zoom(by: number): void { const away = this.#camera.position.clone().sub(this.#target); this.#camera.position.copy(this.#target).add(away.setLength(THREE.MathUtils.clamp(away.length() * by, 0.8, 8))); this.#wake(); }
  #home(): void { this.#camera.position.copy(this.#target).add(this.#away); this.#camera.lookAt(this.#target); this.#wake(); }

  #leaveTrail(x: number, y: number): void {
    const points = this.#trail.geometry.getAttribute('position') as THREE.BufferAttribute, last = this.#trailLength - 1;
    if (this.#trailLength >= TRAIL_POINTS || (last >= 0 && Math.hypot(x - points.getX(last), y - points.getY(last)) < TRAIL_STEP)) return;
    points.setXYZ(this.#trailLength++, x, y, 0.004);
    points.needsUpdate = true;
    this.#trail.geometry.setDrawRange(0, this.#trailLength);
  }

  #buildFlag(): void {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 12).rotateX(Math.PI / 2).translate(0, 0, 0.3), new THREE.MeshStandardMaterial({ color: POLE }));
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.006, 0.14).translate(0.105, 0, 0.52), this.#cloth);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 64), this.#disc), ring = new THREE.Mesh(new THREE.RingGeometry(0.965, 1, 64), this.#ring);
    disc.name = ring.name = 'zone';
    ring.position.z = 0.001;
    pole.castShadow = cloth.castShadow = true;
    this.#flag.add(disc, ring, pole, cloth);
    this.#flag.visible = false;
  }

  #restyle(): void {
    const css = getComputedStyle(this.#container), colors = PALETTE[document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'], stage = new THREE.Color(css.getPropertyValue('--stage').trim()), force = css.getPropertyValue('--force').trim();
    this.#cubeColors = { face: css.getPropertyValue('--line-strong').trim(), edge: css.getPropertyValue('--text-muted').trim() };
    this.#scene.background = stage;
    this.#scene.fog = new THREE.Fog(stage, 3.5, 11);
    this.#light.color.setHex(colors.sky);
    this.#light.groundColor.setHex(colors.ground);
    this.#light.intensity = 1.6;
    this.#floor.material.opacity = colors.shadow;
    this.#grid.material.color.setHex(colors.grid);
    for (const material of [this.#cloth, this.#disc, this.#ring]) material.color.set(force);
    // SDK tô robot bằng màu của mô hình: vỏ sáng, động cơ tối. Đổi sang màu theo nền, không sửa SDK.
    // Mặt bàn của robot tay là hình hộp đầu tiên, vật trên bàn đứng sau và giữ màu riêng.
    const table = this.#shapes.findIndex(({ type }) => type === 'box');
    this.#robot.group.children.forEach((child, i) => {
      const { type, color } = this.#shapes[i]!, mesh = child as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
      if (type === 'plane') mesh.visible = false;
      if (type === 'mesh') mesh.material.color.setHex(color[0] > 0.5 ? colors.shell : colors.motor);
      if (i === table) mesh.material.color.setHex(colors.table);
    });
    this.#wake();
  }

  #fit(): void {
    const { clientWidth: width, clientHeight: height } = this.#container;
    if (!width || !height) return;
    this.#renderer.setSize(width, height);
    this.#camera.aspect = width / height;
    this.#camera.updateProjectionMatrix();
    this.#wake();
    // Đổi cỡ làm khung vẽ trắng một nhịp, nên vẽ lại ngay trong nhịp này.
    this.#tick();
  }
}
