/** Luật của phần lắp ráp: khối nào lắp được lúc nào, dây nào hiện ra, và bật điện thì chuyện gì xảy ra. Hàm thuần. */
import { BOARDS, type BoardId, type Link, LINKS, SAFE_VOLTS, type Side, type Volts } from './parts.ts';

/** Một chỗ gắn trên thân robot. Học sinh gắn khối nào vào chỗ nào cũng được, kể cả sang chân bên kia. */
export type Slot = `${Side}_${Link}`;
export const SLOTS: readonly Slot[] = (['left', 'right'] as const).flatMap((side) => LINKS.map((link): Slot => `${side}_${link}`));
/** Khối đang nằm đâu. slot null: thả lơ lửng, chưa gắn vào đâu. at: lệch bao nhiêu so với chỗ đúng, mét. */
export interface Spot { slot: Slot | null; at: readonly [number, number, number] }
export type Spots = Partial<Record<Link, Spot>>;
/** loose: chưa gắn vào đâu. otherLeg: đúng khối mà sang chân phải. swapped: gắn vào chỗ của khối khác. */
export interface Mistake { link: Link; why: 'loose' | 'otherLeg' | 'swapped' }
export interface ShellCheck { good: boolean; missing: Link[]; mistakes: Mistake[] }
export function checkShell(spots: Spots): ShellCheck {
  const missing = LINKS.filter((link) => !spots[link]), mistakes = LINKS.flatMap((link): Mistake[] => { const spot = spots[link]; if (!spot || spot.slot === `left_${link}`) return []; return [{ link, why: !spot.slot ? 'loose' : spot.slot.startsWith('right') ? 'otherLeg' : 'swapped' }]; });
  return { good: !missing.length && !mistakes.length, missing, mistakes };
}
/** Hai khối không nằm chung một chỗ. */
export const freeSlots = (spots: Spots, mine: Link): Slot[] => { const taken = LINKS.filter((link) => link !== mine).map((link) => spots[link]?.slot); return SLOTS.filter((slot) => !taken.includes(slot)); };

export type WireKind = 'power' | 'usb' | 'can';
export type End = BoardId | 'battery' | 'motors';
export interface Wire { from: End; to: End; kind: WireKind }
export const WIRES: readonly Wire[] = [
  { from: 'battery', to: 'switch', kind: 'power' }, { from: 'switch', to: 'buck', kind: 'power' }, { from: 'buck', to: 'brain', kind: 'power' }, { from: 'switch', to: 'can', kind: 'power' },
  { from: 'brain', to: 'imu', kind: 'usb' }, { from: 'brain', to: 'can', kind: 'usb' }, { from: 'brain', to: 'radio', kind: 'usb' }, { from: 'can', to: 'motors', kind: 'can' },
];
/** Dây chỉ hiện khi có đủ hai đầu. Pin và động cơ lúc nào cũng có sẵn chỗ chờ. */
export const wiresOf = (have: readonly BoardId[]): Wire[] => WIRES.filter(({ from, to }) => [from, to].every((end) => end === 'battery' || end === 'motors' || have.includes(end)));

/** good: đứng vững và nghe lệnh. deaf: đứng vững mà không nghe tay cầm. fall: ngã. boom: nổ rồi ngã. */
export type Ending = 'good' | 'deaf' | 'fall' | 'boom';
/** Vì sao ra kết quả đó. */
export type Cause = 'ok' | 'noSwitch' | 'highVolts' | 'lowVolts' | 'noBuck' | 'missing' | 'noRadio';
export interface Verdict { ending: Ending; cause: Cause; /** Mọi khối còn thiếu, kể cả khối không phải nguyên nhân, để học sinh sửa một lần. */ missing: BoardId[] }
/** Thiếu một trong ba khối này là robot không giữ được thăng bằng. */
const BALANCE: readonly BoardId[] = ['brain', 'imu', 'can'];

/** Mã lỗi hiện trên bảng báo, như máy thật. Mỗi nguyên nhân một mã cố định, để học sinh và thầy cô gọi tên được lỗi. */
export function codeOf({ cause, missing }: Verdict): string {
  if (cause === 'ok') return 'OK';
  if (cause === 'missing') return ({ brain: 'E05', imu: 'E06', can: 'E07', buck: 'E04' } as Partial<Record<BoardId, string>>)[mainOf(missing)] ?? 'E00';
  return { noSwitch: 'E01', highVolts: 'E02', lowVolts: 'E03', noBuck: 'E04', noRadio: 'E08' }[cause];
}
/** Khối thiếu quan trọng nhất, dùng để giải thích. Không có bộ não thì mọi thứ khác chưa cần bàn. */
export const mainOf = (missing: readonly BoardId[]): BoardId => (['brain', 'imu', 'can', 'buck', 'switch', 'radio'] as const).find((one) => missing.includes(one)) ?? 'brain';

export function powerOn(have: readonly BoardId[], volts: Volts): Verdict {
  const missing = BOARDS.filter((one) => !have.includes(one)), lacks = (one: BoardId): boolean => missing.includes(one), end = (ending: Ending, cause: Cause): Verdict => ({ ending, cause, missing });
  // Không có công tắc thì điện chưa vào tới đâu, nên không có gì nổ được.
  if (lacks('switch')) return end('fall', 'noSwitch');
  if (volts > SAFE_VOLTS[1]) return end('boom', 'highVolts');
  if (volts < SAFE_VOLTS[0]) return end('fall', 'lowVolts');
  // Có máy tính mà không có mạch hạ áp thì điện của pin chạy thẳng vào máy tính.
  if (lacks('buck') && !lacks('brain')) return end('boom', 'noBuck');
  if (lacks('buck') || BALANCE.some(lacks)) return end('fall', 'missing');
  return lacks('radio') ? end('deaf', 'noRadio') : end('good', 'ok');
}
