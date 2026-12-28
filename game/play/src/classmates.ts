/** Bảng xếp hạng mẫu: bạn cùng lớp là tên bịa, chỉ có ở bản dùng thử. Bảng thật cần máy chủ chấm lại kết quả. */
import type { RobotLook } from 'contracts';
import { BARE, paintAll, PRESETS } from '../../../apps/web/src/scene3d/index.ts';
import { beats, type Game } from './games.ts';

/** Trang trí cho một robot, tính theo tên các bộ phận của nó. */
export type Dressing = (parts: readonly string[]) => RobotLook;
export interface Row { name: string; me: boolean; value: number | null; /** Chưa chơi thì chưa có hạng. */ rank: number | null; dressing: Dressing }

const NAMES = ['Bảo Ngọc', 'Gia Hân', 'Đức Anh', 'Khánh Linh', 'Minh Khôi', 'Thảo Vy', 'Tuấn Kiệt', 'Phương Nhi', 'Hoàng Nam', 'Quỳnh Chi'];
const WEAR: RobotLook['wear'][] = [{ hat: 'santa' }, { horns: 'unicorn', glasses: 'hearts' }, { hat: 'wizard' }, { glasses: 'shades', hair: 'mohawk' }, { horns: 'devil' }, { hat: 'party', glasses: 'round' }];
/** Số từ 0 tới 1, cùng chữ thì lần nào cũng ra cùng số. */
function chance(text: string): number { let hash = 2166136261; for (const letter of text) hash = Math.imul(hash ^ letter.codePointAt(0)!, 16777619) >>> 0; return ((hash >>> 10) % 1000) / 1000; }

export function boardOf(game: Game, me: { name: string; value: number | null; look: RobotLook }): Row[] {
  const [best, worst] = game.sample, rows: Omit<Row, 'rank'>[] = [
    { name: me.name, me: true, value: me.value, dressing: () => me.look },
    ...NAMES.map((name, i) => ({ name, me: false, value: Number((best + chance(name + game.id) * (worst - best)).toFixed(game.unit === 's' ? 2 : 1)), dressing: (parts: readonly string[]) => ({ ...BARE, colors: paintAll(parts, PRESETS[Math.floor(chance(name) * PRESETS.length)]!.colors), wear: WEAR[i % WEAR.length]! }) })),
  ];
  const ahead = (a: number | null, b: number | null): boolean => a !== null && (b === null || beats(game, a, b));
  return rows.map((row) => ({ ...row, rank: row.value === null ? null : 1 + rows.filter(({ value }) => ahead(value, row.value)).length }))
    .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity) || a.name.localeCompare(b.name, 'vi'));
}
export const rankOf = (game: Game, value: number): number => boardOf(game, { name: '', value, look: BARE }).find(({ me }) => me)!.rank!;
