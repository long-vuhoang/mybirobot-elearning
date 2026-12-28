/** Ngày và chuỗi ngày học theo giờ Việt Nam. Hàm thuần, cùng luật với apps/web/src/data/streak.ts. Ngày viết dạng 2026-12-28. */
import type { Streak } from 'contracts';

const DAY_MS = 86_400_000;
export const shiftDay = (day: string, by: number): string => new Date(Date.parse(`${day}T00:00:00Z`) + by * DAY_MS).toISOString().slice(0, 10);

/** Chưa học hôm nay thì chuỗi tới hôm qua vẫn còn. Nghỉ trọn một ngày thì chuỗi bắt đầu lại. */
export function streakOf(studied: readonly string[], today: string): Streak {
  const days = new Set(studied);
  let length = 0;
  for (let day = days.has(today) ? today : shiftDay(today, -1); days.has(day); day = shiftDay(day, -1)) length++;
  return { days: length, today: days.has(today), week: Array.from({ length: 7 }, (_, i) => days.has(shiftDay(today, i - 6))) };
}
