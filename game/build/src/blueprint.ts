/** Bản vẽ 2D lấy từ chính lưới 3D của robot, nên lúc nào cũng đúng hình dáng thật. Vẽ bằng canvas thường, không tốn thêm khung WebGL. */
import * as THREE from 'three';

type Piece = THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
export type Face = 'front' | 'side';
interface Flat { triangles: Float32Array; edges: Float32Array }
const kept = new WeakMap<Piece, Partial<Record<Face, Flat>>>();
/** Góc gập từ chừng này độ thì vẽ thành nét. */
const CREASE = 34;

/** Chiếu một khối lên giấy ở tư thế đang đứng. Tính một lần rồi giữ lại. */
function flatten(mesh: Piece, face: Face): Flat {
  const all = kept.get(mesh) ?? {}, old = all[face];
  if (old) return old;
  const point = new THREE.Vector3(), project = (geometry: THREE.BufferGeometry): Float32Array => { const at = geometry.getAttribute('position'), out = new Float32Array(at.count * 2); for (let i = 0; i < at.count; i++) { point.fromBufferAttribute(at, i).applyQuaternion(mesh.quaternion).add(mesh.position); out[2 * i] = face === 'front' ? point.y : -point.x; out[2 * i + 1] = -point.z; } return out; };
  const lines = new THREE.EdgesGeometry(mesh.geometry, CREASE), made = { triangles: project(mesh.geometry), edges: project(lines) };
  lines.dispose();
  kept.set(mesh, { ...all, [face]: made });
  return made;
}

/** Vẽ các khối vừa khít khung. marked: khối cần chú ý, tô sáng. Gọi lúc robot đang đứng yên trên giá, trước khi kéo khối nào. */
export function drawBlueprint<P extends Piece>(canvas: HTMLCanvasElement, pieces: readonly P[], face: Face, marked: (piece: P) => boolean): void {
  const pen = canvas.getContext('2d'), ratio = Math.min(2, devicePixelRatio || 1), { clientWidth: width, clientHeight: height } = canvas;
  if (!pen || !width || !height) return;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const flats = pieces.map((piece) => ({ ...flatten(piece, face), marked: marked(piece) })).sort((a, b) => Number(a.marked) - Number(b.marked));
  let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const { triangles } of flats) for (let i = 0; i < triangles.length; i += 2) { left = Math.min(left, triangles[i]!); right = Math.max(right, triangles[i]!); top = Math.min(top, triangles[i + 1]!); bottom = Math.max(bottom, triangles[i + 1]!); }
  const scale = Math.min((width * 0.9) / (right - left), (height * 0.9) / (bottom - top)), style = getComputedStyle(canvas), [line, fill, mark, markFill] = ['--ink', '--ink-fill', '--ink-mark', '--ink-mark-fill'].map((name) => style.getPropertyValue(name).trim());
  pen.setTransform(ratio * scale, 0, 0, ratio * scale, ratio * (width / 2 - (scale * (left + right)) / 2), ratio * (height / 2 - (scale * (top + bottom)) / 2));
  pen.lineJoin = 'round';
  const trace = (points: Float32Array, corners: 2 | 3): void => { pen.beginPath(); for (let i = 0; i < points.length; i += 2 * corners) { pen.moveTo(points[i]!, points[i + 1]!); for (let k = 1; k < corners; k++) pen.lineTo(points[i + 2 * k]!, points[i + 2 * k + 1]!); if (corners === 3) pen.closePath(); } };
  for (const { triangles, edges, marked: on } of flats) {
    // Vẽ viền dày rồi tô đè lên, phần còn thò ra chính là đường bao ngoài của khối.
    trace(triangles, 3);
    pen.strokeStyle = pen.fillStyle = (on ? mark : line)!;
    pen.lineWidth = 2.6 / scale;
    pen.stroke();
    pen.strokeStyle = pen.fillStyle = (on ? markFill : fill)!;
    pen.lineWidth = 0.4 / scale;
    pen.fill();
    pen.stroke();
    trace(edges, 2);
    pen.strokeStyle = (on ? mark : line)!;
    pen.lineWidth = 0.55 / scale;
    pen.stroke();
  }
}
