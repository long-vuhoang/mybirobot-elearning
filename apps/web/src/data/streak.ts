/** Chuỗi ngày học. Hàm thuần; máy chủ thật sẽ tính cùng cách từ step_attempts và submissions. */
import type { Streak } from 'contracts';

const DAY_MS = 86_400_000;
/** Ngày theo giờ Việt Nam, dạng 2026-12-28. */
export const dayOf = (at: Date): string => at.toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
export const shiftDay = (day: string, by: number): string => new Date(Date.parse(`${day}T00:00:00Z`) + by * DAY_MS).toISOString().slice(0, 10);

/** Thứ trong tuần của bảy ngày gần nhất, 0 là chủ nhật. */
export const weekdaysTo = (today: string): number[] => Array.from({ length: 7 }, (_, i) => new Date(`${shiftDay(today, i - 6)}T00:00:00Z`).getUTCDay());

/** Chưa học hôm nay thì chuỗi tới hôm qua vẫn còn. Nghỉ trọn một ngày thì chuỗi bắt đầu lại. */
export function streakOf(studied: readonly string[], today: string): Streak {
  const days = new Set(studied);
  let length = 0;
  for (let day = days.has(today) ? today : shiftDay(today, -1); days.has(day); day = shiftDay(day, -1)) length++;
  return { days: length, today: days.has(today), week: Array.from({ length: 7 }, (_, i) => days.has(shiftDay(today, i - 6))) };
}
