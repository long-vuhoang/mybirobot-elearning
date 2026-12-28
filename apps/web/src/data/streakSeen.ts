/** Màn chuỗi ngày chỉ hiện một lần mỗi ngày cho mỗi học sinh. Nhớ theo tên đăng nhập, vì trường dùng máy chung. */
import { dayOf } from './streak.ts';

const keyOf = (username: string): string => `mybirobot.chuoi.${username}`;
/** Dùng khi trình duyệt chặn bộ nhớ trang, nếu không thì bài nào xong cũng hiện lại. */
const remembered = new Map<string, string>();

/** Hôm nay đã cho xem chưa. Hỏi xong là tính như đã xem. */
export function firstStreakToday(username: string, now = new Date()): boolean {
  const today = dayOf(now), key = keyOf(username);
  let last = remembered.get(key);
  try { last = localStorage.getItem(key) ?? last; } catch { /* Dùng phần nhớ trong trang. */ }
  if (last === today) return false;
  remembered.set(key, today);
  try { localStorage.setItem(key, today); } catch { /* Như trên. */ }
  return true;
}
