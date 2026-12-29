/** Các trò, theo thứ tự trên màn. Câu chữ nằm ở text.ts. */
import type { GameId } from './rules/index.ts';

export type Unit = 's' | 'cm' | 'deg' | 'm';
export interface Game { id: GameId; unit: Unit; /** Số nhỏ hơn là tốt hơn. */ low: boolean; /** Khoảng kết quả của bạn cùng lớp trong bảng mẫu. */ sample: readonly [best: number, worst: number] }
export const GAMES: readonly Game[] = [
  { id: 'race', unit: 's', low: true, sample: [6.9, 12.5] },
  { id: 'hop', unit: 'cm', low: false, sample: [16.8, 9.5] },
  { id: 'gap', unit: 'cm', low: false, sample: [41, 20] },
  { id: 'skate', unit: 's', low: true, sample: [13.4, 25] },
  { id: 'ball', unit: 's', low: true, sample: [4.4, 10] },
  { id: 'slope', unit: 'deg', low: false, sample: [14, 7] },
  { id: 'terrain', unit: 'm', low: false, sample: [11.6, 4.5] },
];
/** Số chữ số lẻ khi hiện và khi so kết quả của từng đơn vị. */
export const DIGITS: Record<Unit, number> = { s: 2, cm: 1, deg: 0, m: 1 };
export const gameOf = (id: string | undefined): Game | undefined => GAMES.find((one) => one.id === id);
export const beats = ({ low }: Game, a: number, b: number): boolean => (low ? a < b : a > b);
