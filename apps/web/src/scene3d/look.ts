/** Bộ trang trí robot, phần tính toán. Hàm thuần, không vẽ gì. */
import { POINT_NUMBERS, ROBOT_LIMITS, type RobotLook, type RobotStroke } from 'contracts';

export type Triple = [number, number, number];
export interface Touch { at: Triple; normal: Triple }
export const BARE: RobotLook = { colors: {}, wear: {}, stickers: [], strokes: [] };

/** Vị trí cất theo phần mười mm, hướng mặt theo phần trăm: nhỏ gọn mà mắt không thấy khác. */
const PLACE = 10_000, FACING = 100;
export const toNumbers = ({ at, normal }: Touch): number[] => [...at.map((v) => Math.round(v * PLACE)), ...normal.map((v) => Math.round(v * FACING))];
export const touchesOf = ({ path }: RobotStroke): Touch[] => Array.from({ length: path.length / POINT_NUMBERS }, (_, i) => { const n = path.slice(i * POINT_NUMBERS, (i + 1) * POINT_NUMBERS); return { at: [n[0]! / PLACE, n[1]! / PLACE, n[2]! / PLACE], normal: [n[3]! / FACING, n[4]! / FACING, n[5]! / FACING] }; });

/** Hai điểm gần hơn chừng này thì bỏ bớt: rê chuột chậm sinh ra hàng trăm điểm chồng nhau. */
const LEAST_STEP = 0.0015;
export const farEnough = (from: Triple, to: Triple): boolean => Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) >= LEAST_STEP;

const pointsIn = (strokes: readonly RobotStroke[]): number => strokes.reduce((sum, { path }) => sum + path.length, 0) / POINT_NUMBERS;
/** Thêm nét vẽ, hoặc null khi robot đã kín nét. Bằng giới hạn của máy chủ. */
export function withStrokes(look: RobotLook, more: readonly RobotStroke[]): RobotLook | null {
  const strokes = [...look.strokes, ...more];
  return strokes.length > ROBOT_LIMITS.strokes || pointsIn(strokes) > ROBOT_LIMITS.points ? null : { ...look, strokes };
}
export const withSticker = (look: RobotLook, sticker: RobotLook['stickers'][number]): RobotLook | null => (look.stickers.length >= ROBOT_LIMITS.stickers ? null : { ...look, stickers: [...look.stickers, sticker] });
/** Bấm vào món đang đeo thì cởi ra. */
export function toggleWear(look: RobotLook, slot: string, kind: string): RobotLook { const { [slot]: now, ...rest } = look.wear; return { ...look, wear: now === kind ? rest : { ...rest, [slot]: kind } }; }
