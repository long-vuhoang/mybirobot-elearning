/** Các trò, theo thứ tự trên màn. Câu chữ nằm ở text.ts. */
import type { GameId } from './rules/index.ts';

export type SoonId = 'slope' | 'terrain' | 'ball';
export interface Game { id: GameId; unit: 's' | 'cm'; /** Số nhỏ hơn là tốt hơn. */ low: boolean; /** Khoảng kết quả của bạn cùng lớp trong bảng mẫu. */ sample: readonly [best: number, worst: number] }
export const GAMES: readonly Game[] = [
  { id: 'race', unit: 's', low: true, sample: [6.9, 12.5] },
  { id: 'hop', unit: 'cm', low: false, sample: [16.8, 9.5] },
  { id: 'gap', unit: 'cm', low: false, sample: [41, 20] },
  { id: 'skate', unit: 's', low: true, sample: [13.4, 25] },
];
/** Chưa có policy riêng nên chưa chơi được. */
export const SOON: readonly SoonId[] = ['slope', 'terrain', 'ball'];
export const gameOf = (id: string | undefined): Game | undefined => GAMES.find((one) => one.id === id);
export const beats = ({ low }: Game, a: number, b: number): boolean => (low ? a < b : a > b);
