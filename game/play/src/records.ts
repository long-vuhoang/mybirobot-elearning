/** Kỷ lục của học sinh và việc đã qua màn trang trí chưa. Chỉ nằm trong máy này, cho tới khi máy chủ chấm lại được kết quả. */
import { beats, type Game } from './games.ts';

interface Saved { best: Partial<Record<Game['id'], number>>; decorated?: boolean }
const keyOf = (username: string): string => `mybirobot.playground.${username}`;
/** Máy trường có thể chặn bộ nhớ trang. Khi đó chỉ nhớ tới lúc đóng trang. */
const memory = new Map<string, Saved>();
function read(username: string): Saved {
  const kept = memory.get(username);
  if (kept) return kept;
  try { const saved = JSON.parse(localStorage.getItem(keyOf(username)) ?? '') as Partial<Saved> | null; return { ...saved, best: { ...saved?.best } }; } catch { return { best: {} }; }
}
function write(username: string, saved: Saved): void { memory.set(username, saved); try { localStorage.setItem(keyOf(username), JSON.stringify(saved)); } catch { /* Vẫn còn trong memory. */ } }

export const bestOf = (username: string, { id }: Game): number | null => { const best = read(username).best[id]; return typeof best === 'number' ? best : null; };
/** Ghi kết quả. first: chơi lần đầu, record: hơn kỷ lục cũ. */
export function keep(username: string, game: Game, value: number): 'first' | 'record' | 'same' {
  const saved = read(username), old = bestOf(username, game);
  if (old !== null && !beats(game, value, old)) return 'same';
  write(username, { ...saved, best: { ...saved.best, [game.id]: value } });
  return old === null ? 'first' : 'record';
}
export const hasDecorated = (username: string): boolean => read(username).decorated === true;
export const markDecorated = (username: string): void => { if (!hasDecorated(username)) write(username, { ...read(username), decorated: true }); };
