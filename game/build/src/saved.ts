/** Lắp dở thì lần sau làm tiếp. Chỉ nằm trong máy này. Việc đã lắp xong thì nhớ ở tài khoản, trên máy chủ. */
import { type BoardId, BOARDS, PIECES } from './parts.ts';
import { checkShell, SLOTS, type Spots } from './rules.ts';

export type Step = 'shell' | 'boards' | 'power';
export interface Saved { step: Step; spots: Spots; have: BoardId[] }
export const FRESH: Saved = { step: 'shell', spots: {}, have: [] };
const keyOf = (username: string): string => `mybirobot.lap-robot.${username}`;
/** Dữ liệu cũ hay hỏng thì bắt đầu lại, không để học sinh kẹt. */
export function readSaved(raw: string | null): Saved {
  try {
    const { step, spots, have } = JSON.parse(raw ?? '') as Partial<Saved>;
    if (!spots || typeof spots !== 'object' || !Array.isArray(have)) return FRESH;
    const kept: Spots = {};
    for (const piece of PIECES) { const spot = spots[piece]; if (spot && (spot.slot === null || SLOTS.includes(spot.slot)) && Array.isArray(spot.at) && spot.at.length === 3 && spot.at.every((one) => Number.isFinite(one) && Math.abs(one) < 2)) kept[piece] = { slot: spot.slot, at: spot.at }; }
    return { spots: kept, have: BOARDS.filter((id) => have.includes(id)), step: checkShell(kept).good && (step === 'boards' || step === 'power') ? 'boards' : 'shell' };
  } catch { return FRESH; }
}
export function load(username: string): Saved { try { return readSaved(localStorage.getItem(keyOf(username))); } catch { return FRESH; } }
export function save(username: string, saved: Saved | null): void { try { if (saved) localStorage.setItem(keyOf(username), JSON.stringify(saved)); else localStorage.removeItem(keyOf(username)); } catch { /* Máy chặn bộ nhớ trang thì lần sau lắp lại từ đầu. */ } }
