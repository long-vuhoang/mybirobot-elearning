/** Từ các ô trong tệp Excel ra danh sách gửi lên máy chủ. Hàm thuần, chỉ dọn dữ liệu, còn đúng hay sai thì máy chủ xét. */
import { ROSTER_LIMITS, type RosterRow } from 'contracts';
import { plain, tidy } from 'contracts/roster';
import { TEXT } from './text.ts';

export type Cell = string | number | boolean | Date | null | undefined;
export interface Sheet { sheet: string; data: readonly (readonly Cell[])[] }
/** ignored: tên những trang tính khác có dữ liệu mà web không đọc. */
export type Reading = { rows: RosterRow[]; ignored: string[] } | { trouble: string };

type Column = 'displayName' | 'grade' | 'className';
/** Tiêu đề viết không dấu, liền nhau. Trường nào cũng có thể viết hơi khác tệp mẫu. */
const HEADS: Record<Column, readonly string[]> = { displayName: ['hoten', 'hovaten', 'hotenhocsinh', 'hovatenhocsinh'], grade: ['khoi', 'khoilop'], className: ['lop', 'tenlop'] };
const NAMES: Record<Column, string> = { displayName: TEXT.name, grade: TEXT.grade, className: TEXT.className_ }, COLUMNS = Object.keys(HEADS) as Column[];
/** Phía trên dòng tiêu đề thường có tên trường, tên danh sách. */
const LOOK_DOWN = 20;

/** Lớp có chữ E, từ 10E1 tới 10E20. */
const MOST_E = 20;
/** Excel tự đổi hai kiểu tên lớp. Gõ 8/1 thành ngày 8 tháng 1, máy cài kiểu Mỹ thì thành ngày 1 tháng 8. Gõ 10E1 thành số 100, vì tưởng là 10 nhân 10. Dựa vào khối để đổi ngược lại. */
function classOf(cell: Cell, grade: string): string {
  if (typeof cell === 'number') { const nth = Array.from({ length: MOST_E }, (_, i) => i + 1).find((one) => Number(`${grade}E${one}`) === cell); return nth === undefined ? wordOf(cell) : `${grade}E${nth}`; }
  if (!(cell instanceof Date)) return wordOf(cell);
  const day = cell.getUTCDate(), month = cell.getUTCMonth() + 1, ways = [`${day}/${month}`, `${month}/${day}`];
  return ways.find((way) => way.startsWith(`${grade}/`)) ?? ways[0]!;
}
const wordOf = (cell: Cell): string => (cell instanceof Date ? `${cell.getUTCDate()}/${cell.getUTCMonth() + 1}` : typeof cell === 'string' || typeof cell === 'number' ? tidy(String(cell)).slice(0, ROSTER_LIMITS.cell) : '');

interface Heading { at: number; columns: Partial<Record<Column, number>> }
/** Dòng nào trong các dòng đầu có nhiều cột cần tìm nhất. */
function headingOf({ data }: Sheet): Heading {
  let best: Heading = { at: 0, columns: {} };
  for (const [at, cells] of data.slice(0, LOOK_DOWN).entries()) {
    const words = cells.map((cell) => plain(wordOf(cell))), columns = Object.fromEntries(COLUMNS.flatMap((column) => { const index = words.findIndex((word) => HEADS[column].includes(word)); return index < 0 ? [] : [[column, index]]; }));
    if (Object.keys(columns).length > Object.keys(best.columns).length) best = { at, columns };
  }
  return best;
}

export function rosterOf(sheets: readonly Sheet[]): Reading {
  const found = sheets.map((sheet) => ({ sheet, heading: headingOf(sheet) })), size = ({ heading }: (typeof found)[number]): number => Object.keys(heading.columns).length;
  const chosen = found.find((one) => size(one) === COLUMNS.length);
  if (!chosen) {
    const nearest = [...found].sort((a, b) => size(b) - size(a))[0], missing = COLUMNS.filter((column) => nearest?.heading.columns[column] === undefined);
    return { trouble: TEXT.trouble.noColumn(missing.map((column) => NAMES[column]).join(', ')) };
  }
  const { sheet, heading: { at, columns } } = chosen, { displayName, grade, className } = columns as Record<Column, number>;
  const rows = sheet.data.slice(at + 1).flatMap((cells, i): RosterRow[] => {
    const level = wordOf(cells[grade]), row = { line: at + i + 2, displayName: wordOf(cells[displayName]), grade: level, className: classOf(cells[className], level) };
    // Dòng trống giữa các lớp thì bỏ qua, không phải lỗi.
    return row.displayName || row.grade || row.className ? [row] : [];
  });
  if (!rows.length) return { trouble: TEXT.trouble.noRows };
  if (rows.length > ROSTER_LIMITS.rows) return { trouble: TEXT.trouble.tooMany(rows.length, ROSTER_LIMITS.rows) };
  return { rows, ignored: sheets.filter((one) => one !== sheet && one.data.some((cells) => cells.some((cell) => wordOf(cell)))).map((one) => one.sheet) };
}

const TOO_BIG = 5 * 1024 * 1024;
export async function readRoster(file: File): Promise<Reading> {
  if (/\.xls$/i.test(file.name)) return { trouble: TEXT.trouble.oldExcel };
  if (file.size > TOO_BIG) return { trouble: TEXT.trouble.tooBig };
  // Chỉ tải khi có tệp. Bản này không mở Worker, vì CSP của trang chặn Worker tạo từ mã.
  const reader = await import('read-excel-file/universal-single-thread').catch(() => null);
  if (!reader) return { trouble: TEXT.trouble.noReader };
  try { return rosterOf(await reader.default(file) as Sheet[]); } catch { return { trouble: TEXT.trouble.notExcel }; }
}

/** Từ tháng 7 là đã nhập danh sách cho năm học mới. */
export const schoolYearOf = (today: Date): string => { const first = today.getFullYear() - (today.getMonth() < 6 ? 1 : 0); return `${first}-${first + 1}`; };
export const yearsAround = (year: string): string[] => [-1, 0, 1].map((by) => { const first = Number(year.slice(0, 4)) + by; return `${first}-${first + 1}`; });
