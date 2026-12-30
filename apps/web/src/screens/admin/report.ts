/** Từ kết quả của các lớp ra những trang của tệp Excel, và hai con số lấy từ phiếu. Hàm thuần. Không có tên học sinh ở đây. */
import type { Effect, Opinion, OpinionResult } from 'contracts';
import { FEWEST_VOTES, percent } from 'contracts/report';
import { TEXT } from './text.ts';

/** applied: thấy web giúp hiểu bài ở lớp, trong những em đã học phần đó ở lớp. keen: muốn học tiếp. */
export function goalsOf(opinions: readonly OpinionResult[]): { applied: number | null; keen: number | null } {
  let helped = 0, taught = 0, yes = 0, votes = 0;
  for (const { counts, votes: here } of opinions) { if (!counts) continue; helped += counts.helps.a_lot + counts.helps.a_little; taught += here - counts.helps.not_taught; yes += counts.more.yes; votes += here; }
  return { applied: percent(helped, taught), keen: percent(yes, votes) };
}

export type Cell = string | number | null;
export interface OutSheet { name: string; rows: Cell[][] }
const X = TEXT.excel, ASKS = Object.entries(TEXT.opinions.asks) as [keyof Opinion, { ask: string; picks: Record<string, string> }][];
export function reportSheets(rooms: readonly { name: string }[], all: readonly { effect: Effect; opinions: readonly OpinionResult[] }[]): OutSheet[] {
  const each = rooms.flatMap(({ name }, i) => (all[i] ? [{ name, ...all[i] }] : []));
  return [
    { name: X.rooms, rows: [[...X.roomHead], ...each.map(({ name, effect, opinions }): Cell[] => { const { applied, keen } = goalsOf(opinions); return [name, effect.students, effect.signedIn, effect.weeks.at(-1)?.students ?? 0, effect.first, applied, keen]; })] },
    { name: X.chapters, rows: [[...X.chapterHead], ...each.flatMap(({ name, effect }) => effect.chapters.map(({ title, finished, first, mark }, i): Cell[] => [name, `${i + 1}. ${title}`, finished, first, mark]))] },
    { name: X.opinions, rows: [[...X.opinionHead], ...each.flatMap(({ name, opinions }) => opinions.flatMap(({ title, votes, counts, leftOut }, i): Cell[][] => (counts
      ? ASKS.flatMap(([ask, { ask: text, picks }]) => Object.entries(picks).map(([key, label]): Cell[] => { const count = (counts[ask] as Record<string, number>)[key]!; return [name, `${i + 1}. ${title}`, votes, text, label, count, percent(count, votes)]; }))
      : leftOut.length ? [[name, `${i + 1}. ${title}`, X.few(FEWEST_VOTES), null, null, null, null]] : [])))] },
    { name: X.notes, rows: X.noteRows.map((row) => [row]) },
  ];
}
