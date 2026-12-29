/** Bản vẽ 2D lấy từ chính lưới 3D của robot, nên lúc nào cũng đúng hình dáng thật. Vẽ một lần lúc tải thành ảnh, để sau đó xem hay phóng to đều không phải tính lại. */
import * as THREE from 'three';

type Piece = THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
export type Face = 'front' | 'side';
/** Góc gập từ chừng này độ thì vẽ thành nét. */
const CREASE = 34, LINE = 'lightcyan', FILL = 'rgb(38 92 148)', MOTOR_LINE = 'gold', MOTOR_FILL = 'rgb(255 215 0 / .16)', NOTE = 'white';
/** Mã động cơ: cỡ chữ, khoảng cách ít nhất giữa hai dòng, và lề, theo điểm ảnh của bản vẽ cao 1000. */
const LETTERS = 42, ROW = 92, MARGIN = 18;

/** Ảnh trong suốt chỉ có nét và phần tô, giấy xanh nằm ở CSS. Động cơ nằm trong vỏ nên vẽ sau cùng, bằng nét đứt màu vàng như bản vẽ kỹ thuật vẽ phần bị che: thấy cỡ to nhỏ và chỗ gắn. Động cơ nào có code thì ghi mã ở lề phải, gạch chân, rồi kéo mũi tên tới đúng chỗ của nó. Gọi lúc robot đang đứng yên, đủ mọi khối. */
export interface Drawn { mesh: Piece; /** Mã ghi trên bản vẽ. Chỉ ghi cho chân học sinh tự lắp. */ code?: string }
export function blueprint(shell: readonly Piece[], motors: readonly Drawn[], face: Face, width: number, height: number): string {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
  if (!pen) return '';
  canvas.width = width;
  canvas.height = height;
  const point = new THREE.Vector3(), flatten = (mesh: Piece, geometry: THREE.BufferGeometry): Float32Array => { const at = geometry.getAttribute('position'), out = new Float32Array(at.count * 2); for (let i = 0; i < at.count; i++) { point.fromBufferAttribute(at, i).applyQuaternion(mesh.quaternion).add(mesh.position); out[2 * i] = face === 'front' ? point.y : -point.x; out[2 * i + 1] = -point.z; } return out; };
  const flatOf = (mesh: Piece): { triangles: Float32Array; edges: Float32Array } => { const lines = new THREE.EdgesGeometry(mesh.geometry, CREASE), flat = { triangles: flatten(mesh, mesh.geometry), edges: flatten(mesh, lines) }; lines.dispose(); return flat; }, flats = shell.map(flatOf);
  let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const { triangles } of flats) for (let i = 0; i < triangles.length; i += 2) { left = Math.min(left, triangles[i]!); right = Math.max(right, triangles[i]!); top = Math.min(top, triangles[i + 1]!); bottom = Math.max(bottom, triangles[i + 1]!); }
  const scale = Math.min((width * 0.92) / (right - left), (height * 0.92) / (bottom - top)), thin = height / 1100;
  // Có mã thì robot dịch sang trái một chút, nhường lề phải cho chữ.
  const labelled = motors.some(({ code }) => code), room = width - scale * (right - left), middle = width / 2 - (labelled ? room * 0.24 : 0);
  const notes: { code: string; x: number; y: number; reach: number }[] = [];
  pen.setTransform(scale, 0, 0, scale, middle - (scale * (left + right)) / 2, height / 2 - (scale * (top + bottom)) / 2);
  pen.lineJoin = 'round';
  const trace = (points: Float32Array, corners: 2 | 3): void => { pen.beginPath(); for (let i = 0; i < points.length; i += 2 * corners) { pen.moveTo(points[i]!, points[i + 1]!); for (let k = 1; k < corners; k++) pen.lineTo(points[i + 2 * k]!, points[i + 2 * k + 1]!); if (corners === 3) pen.closePath(); } };
  const ink = (color: string, wide: number, fill: boolean): void => { pen.strokeStyle = pen.fillStyle = color; pen.lineWidth = (wide * thin) / scale; if (fill) pen.fill(); pen.stroke(); };
  // Vẽ viền dày rồi tô đè lên, phần còn thò ra chính là đường bao ngoài của khối.
  for (const { triangles, edges } of flats) { trace(triangles, 3); ink(LINE, 7, false); ink(FILL, 1, true); trace(edges, 2); ink(LINE, 1.5, false); }
  // Chỉ lấy khung bao của động cơ: chi tiết bên trong rối mắt mà không giúp tìm chỗ.
  pen.setLineDash([(14 * thin) / scale, (9 * thin) / scale]);
  pen.strokeStyle = MOTOR_LINE;
  pen.fillStyle = MOTOR_FILL;
  pen.lineWidth = (4 * thin) / scale;
  for (const { mesh, code } of motors) {
    const { triangles } = flatOf(mesh);
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (let i = 0; i < triangles.length; i += 2) { x0 = Math.min(x0, triangles[i]!); x1 = Math.max(x1, triangles[i]!); y0 = Math.min(y0, triangles[i + 1]!); y1 = Math.max(y1, triangles[i + 1]!); }
    // Nhìn dọc theo trục thì động cơ là hình tròn, nhìn ngang thì là hình chữ nhật.
    const round = Math.abs(new THREE.Vector3(0, 1, 0).applyQuaternion(mesh.quaternion).dot(face === 'front' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0))) > 0.9;
    pen.beginPath();
    if (round) pen.ellipse((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, 0, 0, 2 * Math.PI); else pen.rect(x0, y0, x1 - x0, y1 - y0);
    pen.fill();
    pen.stroke();
    const place = new DOMPoint((x0 + x1) / 2, (y0 + y1) / 2).matrixTransform(pen.getTransform());
    if (code) notes.push({ code, x: place.x, y: place.y, reach: (Math.min(x1 - x0, y1 - y0) / 2) * scale });
  }
  annotate(pen, notes, width);
  return canvas.toDataURL('image/png');
}

/** Ghi mã động cơ ở lề phải, dòng này không đè dòng kia, mỗi mã một mũi tên tới đúng động cơ. */
function annotate(pen: CanvasRenderingContext2D, notes: { code: string; x: number; y: number; reach: number }[], width: number): void {
  if (!notes.length) return;
  pen.resetTransform();
  pen.setLineDash([]);
  pen.font = `800 ${LETTERS}px "Be Vietnam Pro", sans-serif`;
  pen.textAlign = 'right';
  pen.textBaseline = 'alphabetic';
  pen.strokeStyle = pen.fillStyle = NOTE;
  pen.lineWidth = 4;
  // Hai động cơ ở cùng một độ cao thì cái nằm trong hơn ghi ở dòng trên, để hai mũi tên không cắt nhau.
  const rows = [...notes].sort((a, b) => (Math.abs(a.y - b.y) > 4 ? a.y - b.y : a.x - b.x)), at: number[] = [];
  rows.forEach(({ y }, i) => at.push(Math.max(y - ROW * 0.55, i ? at[i - 1]! + ROW : LETTERS + MARGIN)));
  rows.forEach(({ code, x, y, reach }, i) => {
    const line = at[i]!, end = width - MARGIN, start = end - pen.measureText(code).width - 6;
    pen.fillText(code, end, line - 10);
    // Mũi tên dừng ở nửa trong của động cơ, để thấy rõ nó chỉ vào cái nào.
    const far = Math.hypot(start - x, line - y), stop = Math.min(reach * 0.55, far * 0.5), [ux, uy] = [(start - x) / far, (line - y) / far], tip = [x + ux * stop, y + uy * stop] as const;
    pen.beginPath();
    pen.moveTo(end, line);
    pen.lineTo(start, line);
    pen.lineTo(tip[0] + ux * 14, tip[1] + uy * 14);
    pen.stroke();
    pen.beginPath();
    pen.moveTo(...tip);
    pen.lineTo(tip[0] + ux * 24 - uy * 10, tip[1] + uy * 24 + ux * 10);
    pen.lineTo(tip[0] + ux * 24 + uy * 10, tip[1] + uy * 24 - ux * 10);
    pen.closePath();
    pen.fill();
  });
}
