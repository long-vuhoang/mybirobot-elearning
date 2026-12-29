/** Luật của phần lắp ráp: khối nào lắp được lúc nào, dây nào hiện ra, và bật điện thì chuyện gì xảy ra. Hàm thuần. */
import { BOARDS, type BoardId, type Link, LINKS, SAFE_VOLTS, type Volts } from './parts.ts';

/** Khối phải có trước khi lắp khối này. null: lắp được ngay. */
export function blockerOf(link: Link, placed: number): Link | null { return LINKS.indexOf(link) > placed ? LINKS[placed]! : null; }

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
