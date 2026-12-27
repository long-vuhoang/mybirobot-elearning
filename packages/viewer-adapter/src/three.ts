import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import type { MeshData, Shape } from 'mybirobot-sdk';

const FLOOR_SIZE = 40;
const CREASE_ANGLE = Math.PI / 5;
const Z_AXIS_FIX = new THREE.Matrix4().makeRotationX(Math.PI / 2);

function createMeshGeometry({ vertices, indices }: MeshData): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  const shaded = toCreasedNormals(geometry, CREASE_ANGLE);
  geometry.dispose();
  return shaded;
}

function createGeometry({ type, size: [a, b, c], mesh }: Shape): THREE.BufferGeometry {
  switch (type) {
    case 'box': return new THREE.BoxGeometry(a * 2, b * 2, c * 2);
    case 'sphere': return new THREE.SphereGeometry(a, 16, 12);
    case 'capsule': return new THREE.CapsuleGeometry(a, b * 2, 6, 16).applyMatrix4(Z_AXIS_FIX);
    case 'cylinder': return new THREE.CylinderGeometry(a, a, b * 2, 24).applyMatrix4(Z_AXIS_FIX);
    case 'mesh':
      if (!mesh) throw new Error('Hình dạng lưới thiếu dữ liệu lưới.');
      return createMeshGeometry(mesh);
    case 'plane': return new THREE.PlaneGeometry(FLOOR_SIZE, FLOOR_SIZE);
  }
}

/** Dựng robot và đồ vật thành một nhóm Three.js. Trục z hướng lên, giống MuJoCo. */
export class RobotView {
  readonly group = new THREE.Group();
  #meshes: THREE.Mesh[] = [];

  setShapes(shapes: readonly Shape[]): void {
    this.dispose();
    for (const shape of shapes) {
      const [r, g, b] = shape.color;
      const color = new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
      const mesh = new THREE.Mesh(createGeometry(shape), new THREE.MeshStandardMaterial({ color, roughness: 0.65 }));
      mesh.castShadow = shape.type !== 'plane';
      mesh.receiveShadow = true;
      this.#meshes.push(mesh);
      this.group.add(mesh);
    }
  }

  applyPoses(poses: Float32Array): void {
    this.#meshes.forEach((mesh, i) => {
      const k = i * 7;
      mesh.position.set(poses[k]!, poses[k + 1]!, poses[k + 2]!);
      mesh.quaternion.set(poses[k + 4]!, poses[k + 5]!, poses[k + 6]!, poses[k + 3]!);
    });
  }

  dispose(): void {
    for (const mesh of this.#meshes) {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
    this.group.clear();
    this.#meshes = [];
  }
}
