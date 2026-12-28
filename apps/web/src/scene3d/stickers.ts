/** Hình sticker, vẽ bằng nét vector nên cỡ nào cũng sắc. Thêm hình mới: thêm một mục vào DRAW. */
import * as THREE from 'three';

const SIZE = 256, WHITE = hex(0xffffff), INK = hex(0x23272b);
function hex(value: number): string { return `#${value.toString(16).padStart(6, '0')}`; }
type Pen = CanvasRenderingContext2D;
const star = (g: Pen, r: number): void => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, k = i % 2 ? r * 0.48 : r; g.lineTo(128 + k * Math.cos(a), 134 + k * Math.sin(a)); } g.closePath(); };
const heart = (g: Pen): void => { g.beginPath(); g.moveTo(128, 222); g.bezierCurveTo(-10, 128, 48, 18, 128, 82); g.bezierCurveTo(208, 18, 266, 128, 128, 222); g.closePath(); };
const bolt = (g: Pen): void => { g.beginPath(); for (const [x, y] of [[150, 20], [58, 146], [118, 146], [96, 236], [200, 104], [138, 104]] as const) g.lineTo(x, y); g.closePath(); };
const flame = (g: Pen, k = 1): void => { const p = (x: number, y: number): [number, number] => [128 + (x - 128) * k, 224 + (y - 224) * k]; g.beginPath(); g.moveTo(...p(136, 22)); g.bezierCurveTo(...p(150, 90), ...p(214, 104), ...p(204, 168)); g.bezierCurveTo(...p(196, 226), ...p(60, 244), ...p(52, 164)); g.bezierCurveTo(...p(48, 122), ...p(82, 112), ...p(84, 74)); g.bezierCurveTo(...p(106, 84), ...p(110, 104), ...p(112, 118)); g.bezierCurveTo(...p(140, 92), ...p(140, 56), ...p(136, 22)); g.closePath(); };
const DRAW: Record<string, (g: Pen, paint: (fill: string) => void) => void> = {
  star: (g, paint) => { star(g, 112); paint(hex(0xffc93c)); }, heart: (g, paint) => { heart(g); paint(hex(0xf0436a)); }, bolt: (g, paint) => { bolt(g); paint(hex(0xffe14d)); }, flame: (g, paint) => { flame(g); paint(hex(0xf4511e)); flame(g, 0.55); g.fillStyle = hex(0xffd54a); g.fill(); },
  smile: (g, paint) => { g.beginPath(); g.arc(128, 128, 104, 0, 7); paint(hex(0xffd93d)); g.fillStyle = INK; for (const x of [94, 162]) { g.beginPath(); g.ellipse(x, 106, 12, 18, 0, 0, 7); g.fill(); } g.beginPath(); g.arc(128, 132, 54, 0.25, Math.PI - 0.25); g.lineWidth = 13; g.lineCap = 'round'; g.strokeStyle = INK; g.stroke(); },
};
export const STICKERS = Object.keys(DRAW);

const made = new Map<string, HTMLCanvasElement>();
/** Có viền trắng như sticker thật. */
export function stickerImage(kind: string): HTMLCanvasElement {
  const known = made.get(kind);
  if (known) return known;
  const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }), g = canvas.getContext('2d')!;
  g.lineJoin = 'round';
  DRAW[kind]!(g, (fill) => { g.lineWidth = 24; g.strokeStyle = WHITE; g.stroke(); g.fillStyle = fill; g.fill(); });
  made.set(kind, canvas);
  return canvas;
}
const textures = new Map<string, THREE.CanvasTexture>();
/** null khi không có hình này, ví dụ hình đã bị bỏ khỏi bản web mới. */
export function stickerTexture(kind: string): THREE.CanvasTexture | null {
  if (!Object.hasOwn(DRAW, kind)) return null;
  let texture = textures.get(kind);
  if (!texture) { texture = new THREE.CanvasTexture(stickerImage(kind)); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4; textures.set(kind, texture); }
  return texture;
}
