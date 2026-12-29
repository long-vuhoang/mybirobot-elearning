/** Luật của phần lắp ráp: khối nào lắp được lúc nào, dây nào hiện ra, và bật điện thì chuyện gì xảy ra. Hàm thuần. */
import { BOARDS, type BoardId, isMotor, kindOf, type Link, LINKS, MOTOR_OF, MOTORS, type Piece, PIECES, SAFE_VOLTS, type Side, type Volts } from './parts.ts';

/** Một chỗ gắn trên robot. Mỗi khớp có hai chỗ: một cho động cơ, một cho khối vỏ. Học sinh gắn mảnh nào vào khớp nào cũng được, kể cả sang chân bên kia. */
export type Slot = `${Side}_${Link}`;
export const SLOTS: readonly Slot[] = (['left', 'right'] as const).flatMap((side) => LINKS.map((link): Slot => `${side}_${link}`));
/** Mảnh đang nằm đâu. slot null: thả lơ lửng, chưa gắn vào đâu. at: tâm của mảnh trong cảnh, mét. */
export interface Spot { slot: Slot | null; at: readonly [number, number, number] }
export type Spots = Partial<Record<Piece, Spot>>;
/** Mảnh này gắn vào đây có đúng không. Hai động cơ cùng loại dùng thay nhau được. */
export const fits = (piece: Piece, slot: Slot): boolean => slot.startsWith('left_') && (isMotor(piece) ? MOTOR_OF[slot.slice(5) as Link] === kindOf(piece) : slot === `left_${piece}`);
/** loose: chưa gắn vào đâu. otherLeg: nằm bên chân phải. swapped: vỏ gắn vào chỗ của khối khác. weak, strong: động cơ yếu quá hay to quá so với khớp at. */
export interface Mistake { piece: Piece; why: 'loose' | 'otherLeg' | 'swapped' | 'weak' | 'strong'; at?: Link }
export interface ShellCheck { good: boolean; missing: Piece[]; mistakes: Mistake[] }
export function checkShell(spots: Spots): ShellCheck {
  const missing = PIECES.filter((piece) => !spots[piece]);
  const mistakes = PIECES.flatMap((piece): Mistake[] => {
    const spot = spots[piece];
    if (!spot || (spot.slot && fits(piece, spot.slot))) return [];
    if (!spot.slot) return [{ piece, why: 'loose' }];
    if (spot.slot.startsWith('right_')) return [{ piece, why: 'otherLeg' }];
    const at = spot.slot.slice(5) as Link;
    return [isMotor(piece) ? { piece, why: MOTORS[kindOf(piece)].torque < MOTORS[MOTOR_OF[at]].torque ? 'weak' : 'strong', at } : { piece, why: 'swapped', at }];
  });
  return { good: !missing.length && !mistakes.length, missing, mistakes };
}
/** Chỗ còn trống cho mảnh này. Động cơ và vỏ không tranh chỗ của nhau. */
export const freeSlots = (spots: Spots, mine: Piece): Slot[] => { const taken = PIECES.filter((piece) => piece !== mine && isMotor(piece) === isMotor(mine)).map((piece) => spots[piece]?.slot); return SLOTS.filter((slot) => !taken.includes(slot)); };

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
