/** Lắp dở thì lần sau làm tiếp. Chỉ nằm trong máy này. Việc đã lắp xong thì nhớ ở tài khoản, trên máy chủ. */
import { type BoardId, BOARDS, LINKS } from './parts.ts';

export type Step = 'shell' | 'boards' | 'power';
export interface Saved { step: Step; /** Số khối đã lắp ở mỗi chân. */ placed: number; have: BoardId[] }
export const FRESH: Saved = { step: 'shell', placed: 0, have: [] };
const keyOf = (username: string): string => `mybirobot.lap-robot.${username}`;
/** Dữ liệu cũ hay hỏng thì bắt đầu lại, không để học sinh kẹt. */
export function readSaved(raw: string | null): Saved {
  try {
    const { step, placed, have } = JSON.parse(raw ?? '') as Partial<Saved>;
    if (typeof placed !== 'number' || !Number.isInteger(placed) || placed < 0 || placed > LINKS.length || !Array.isArray(have)) return FRESH;
    const whole = placed === LINKS.length;
    return { placed, have: BOARDS.filter((id) => have.includes(id)), step: whole && (step === 'boards' || step === 'power') ? 'boards' : 'shell' };
  } catch { return FRESH; }
}
export function load(username: string): Saved { try { return readSaved(localStorage.getItem(keyOf(username))); } catch { return FRESH; } }
export function save(username: string, saved: Saved | null): void { try { if (saved) localStorage.setItem(keyOf(username), JSON.stringify(saved)); else localStorage.removeItem(keyOf(username)); } catch { /* Máy chặn bộ nhớ trang thì lần sau lắp lại từ đầu. */ } }
