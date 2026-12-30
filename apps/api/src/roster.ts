/** Kiểm tra danh sách lớp nhập từ Excel. Hàm thuần, luật 1 tới 5 ở docs/13. Trình duyệt có kiểm trước thì ở đây vẫn kiểm lại từ đầu. */
import type { RosterProblem, RosterRow } from 'contracts';
import { tidy } from './naming.ts';

const GRADE_LEAST = 5, GRADE_MOST = 12, CLASS_MOST = 30;

export interface Pupil { line: number; displayName: string; grade: number; className: string }

/** "8 a" và "8A" là một lớp. */
export const classKey = (className: string): string => tidy(className).toLocaleLowerCase('vi').replaceAll(' ', '');
/** Trường hay viết hoa cả họ tên, lần sau lại viết thường: vẫn là một em. */
export const pupilKey = (displayName: string, className: string): string => `${tidy(displayName).toLocaleLowerCase('vi')}/${classKey(className)}`;

type Fault = Omit<RosterProblem, 'line'>;
function faultsOf({ displayName, grade, className }: RosterRow): Fault[] {
  const name = tidy(displayName), level = tidy(grade), room = tidy(className), number = /^\d{1,2}$/.test(level) ? Number(level) : null, faults: Fault[] = [];
  const say = (column: Fault['column'], message: string): void => { faults.push({ column, message }); };
  if (!name) say('displayName', 'chưa có họ tên.');
  // Ký tự điều khiển và nửa ký tự lẻ thì cơ sở dữ liệu không lưu được.
  else if (!/\p{L}/u.test(name) || /[\p{Cc}\p{Surrogate}]/u.test(name)) say('displayName', 'họ tên không đúng.');
  if (!level) say('grade', 'chưa có khối.');
  else if (number !== null && number >= 1 && number < GRADE_LEAST) say('grade', `chưa hỗ trợ lớp ${number}.`);
  else if (number === null || number < GRADE_LEAST || number > GRADE_MOST) say('grade', `khối phải là số từ ${GRADE_LEAST} tới ${GRADE_MOST}.`);
  if (!room) say('className', 'chưa có lớp.');
  else if (room.length > CLASS_MOST || /[\p{Cc}\p{Surrogate}]/u.test(room)) say('className', 'tên lớp không đúng.');
  else if (!/^\d/.test(room)) say('className', 'tên lớp phải bắt đầu bằng số khối, ví dụ 8A.');
  // Khối đã sai thì báo khối là đủ, đừng báo hai lỗi cho một chỗ gõ nhầm.
  else if (number !== null && number >= GRADE_LEAST && number <= GRADE_MOST && Number(/^\d+/.exec(room)![0]) !== number) say('className', `khối ${number} nhưng lớp ghi ${room}.`);
  return faults;
}

/** Tìm hết mọi lỗi của mọi dòng, không dừng ở lỗi đầu. Có lỗi thì pupils trống. */
export function checkRoster(rows: readonly RosterRow[]): { problems: RosterProblem[]; pupils: Pupil[] } {
  const seen = new Map<string, number>(), problems = rows.flatMap((row): RosterProblem[] => {
    const faults = faultsOf(row);
    if (!faults.length) {
      const key = pupilKey(row.displayName, row.className), before = seen.get(key);
      if (before === undefined) seen.set(key, row.line);
      else faults.push({ column: null, message: `trùng họ tên và lớp với dòng ${before}. Để lại một dòng, em còn lại thêm riêng sau.` });
    }
    return faults.map(({ column, message }) => ({ line: row.line, column, message: `Dòng ${row.line}: ${message}` }));
  });
  return { problems, pupils: problems.length ? [] : rows.map(({ line, displayName, grade, className }) => ({ line, displayName: tidy(displayName), grade: Number(tidy(grade)), className: tidy(className) })) };
}
