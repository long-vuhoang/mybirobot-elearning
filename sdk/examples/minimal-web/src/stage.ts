import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { PoseFrame, Scene, Shape } from 'mybirobot-sdk';
import { PoseBuffer } from 'viewer-adapter';
import { RobotView } from 'viewer-adapter/three';

const CAMERA = {
  biped: { position: [1.35, -1.5, 1.0], target: [0.3, 0.15, 0.2] },
  arms: { position: [1.5, -0.95, 1.6], target: [0.1, 0, 1.06] },
} as const;

/** Khung 3D. Không biết gì về vật lý, chỉ vẽ những gì mô phỏng gửi sang. */
export class Stage {
  #renderer: THREE.WebGLRenderer;
  #scene = new THREE.Scene();
  #camera = new THREE.PerspectiveCamera(40, 1, 0.05, 60);
  #controls: OrbitControls;
  #robot = new RobotView();
  #poses = new PoseBuffer();
  #flag = createFlag();
  #followed = new THREE.Vector3();
  #follow = false;

  constructor(container: HTMLElement) {
    this.#renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
    this.#renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.#renderer.shadowMap.enabled = true;
    container.append(this.#renderer.domElement);
    this.#scene.background = new THREE.Color('#e4eaf1');
    this.#scene.fog = new THREE.Fog('#e4eaf1', 6, 16);
    const sun = new THREE.DirectionalLight('#ffffff', 2.4);
    sun.position.set(1.5, -2, 4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = 0.01;
    Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 });
    const grid = new THREE.GridHelper(20, 40, '#9fb0c3', '#c6d0db').rotateX(Math.PI / 2);
    grid.position.z = 0.002;
    this.#scene.add(new THREE.HemisphereLight('#ffffff', '#b9c4d0', 1.6), sun, grid, this.#robot.group, this.#flag);
    this.#camera.up.set(0, 0, 1);
    this.#controls = new OrbitControls(this.#camera, this.#renderer.domElement);
    new ResizeObserver(() => this.#resize(container)).observe(container);
    this.#renderer.setAnimationLoop(() => this.#draw());
  }

  show(scene: Scene, shapes: Shape[]): void {
    this.#poses.clear();
    this.#robot.setShapes(shapes);
    this.#flag.visible = scene.goal !== undefined;
    if (scene.goal) {
      this.#flag.position.set(scene.goal.x, scene.goal.y, 0.004);
      this.#flag.getObjectByName('ring')!.scale.setScalar(scene.goal.radius);
    }
    const { position, target } = CAMERA[scene.robot];
    this.#camera.position.fromArray(position);
    this.#controls.target.fromArray(target);
    this.#followed.set(0, 0, 0);
    this.#follow = scene.robot === 'biped' && !scene.suspended;
  }

  push(frame: PoseFrame): void { this.#poses.push(frame, performance.now()); }

  #draw(): void {
    const poses = this.#poses.sample(performance.now());
    if (poses) {
      this.#robot.applyPoses(poses);
      if (this.#follow) this.#followRobot(poses);
    }
    this.#controls.update();
    this.#renderer.render(this.#scene, this.#camera);
  }

  /** Hình thứ hai trong mô hình robot chân là thân; hình đầu là sàn. */
  #followRobot(poses: Float32Array): void {
    const moved = new THREE.Vector3(poses[7]!, poses[8]!, 0).sub(this.#followed).multiplyScalar(0.05);
    this.#followed.add(moved);
    this.#camera.position.add(moved);
    this.#controls.target.add(moved);
  }

  #resize(container: HTMLElement): void {
    const { clientWidth: width, clientHeight: height } = container;
    if (width === 0 || height === 0) return;
    this.#renderer.setSize(width, height);
    this.#camera.aspect = width / height;
    this.#camera.updateProjectionMatrix();
  }
}

function createFlag(): THREE.Group {
  const flag = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: '#2f9e5b', transparent: true, opacity: 0.3 }));
  ring.name = 'ring';
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.5).rotateX(Math.PI / 2).translate(0, 0, 0.25), new THREE.MeshStandardMaterial({ color: '#59636f' }));
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.006, 0.1).translate(0.085, 0, 0.44), new THREE.MeshStandardMaterial({ color: '#2f9e5b' }));
  return flag.add(ring, pole, cloth);
}
