/** Đặt mũi tên và ô chữ quanh chỗ đang chỉ. Hàm thuần, mọi số đo tính bằng px trong khung nhìn. */
export interface Box { left: number; top: number; width: number; height: number }
export interface Size { width: number; height: number }
export interface Point { x: number; y: number }
export interface Placing { hole: Box; /** Góc trên trái của hình mũi tên, đầu nhọn nằm ở góc này. */ arrow: Point; note: Point }

/** Cạnh của hình mũi tên, bằng số trong tour.css. */
export const ARROW = 92;
const RING = 8, EDGE = 14, GAP = 22;
const clamp = (value: number, least: number, most: number): number => Math.max(least, Math.min(most, value));

/** Mũi tên chỉ từ dưới lên. Ô chữ nằm chéo dưới mũi tên, không đủ chỗ thì sang trái, rồi lên trên chỗ đang chỉ. Không bao giờ che chỗ đang chỉ. */
export function place(target: Box, note: Size, view: Size): Placing {
  const bottom = target.top + target.height, hole = { left: target.left - RING, top: target.top - RING, width: target.width + 2 * RING, height: target.height + 2 * RING };
  const arrow = { x: clamp(target.left + target.width * 0.6, EDGE, view.width - ARROW - EDGE), y: bottom - 2 };
  let x = arrow.x + ARROW - 8, y = arrow.y + 56;
  if (x + note.width > view.width - EDGE) { x = arrow.x - note.width + 30; y = arrow.y + ARROW; }
  if (y + note.height > view.height - EDGE) y = hole.top - note.height - GAP;
  return { hole, arrow, note: { x: clamp(x, EDGE, Math.max(EDGE, view.width - note.width - EDGE)), y: Math.max(EDGE, y) } };
}
