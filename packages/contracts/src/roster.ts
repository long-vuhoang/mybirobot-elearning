/** Luật nhập danh sách lớp và tạo tài khoản, docs/13. Máy chủ và bản dùng thử dùng chung, để hai nơi không nói khác nhau. Hàm thuần: số ngẫu nhiên do nơi gọi đưa vào. */
import type { RosterClass, RosterProblem, RosterRow, RosterWarning } from './types.ts';

/** Cho một số ngẫu nhiên từ 0 tới below - 1, từ nguồn dùng được cho bảo mật. */
export type Pick = (below: number) => number;

// ───────────── Tên đăng nhập và mật khẩu ban đầu ─────────────
/** NFKC tách vài ký tự hiếm thành dấu nháy và chữ, nên sửa dấu nháy cả trước lẫn sau. */
const straight = (text: string): string => text.replace(/[’‘ʼ`´′＇]/g, "'");
/** Đưa chữ về một dạng trước khi so hay lưu. Hai cách mã hóa dấu tiếng Việt nhìn giống hệt nhau, chữ chép từ web hay Word có ký tự ẩn, chữ kiểu toàn khổ hay in đậm toán học, và mỗi máy gõ một kiểu dấu nháy. */
export const tidy = (text: string): string => straight(straight(text).replace(/\p{Cf}/gu, '').normalize('NFKC')).trim().replace(/\s+/g, ' ');

/** Chữ ß viết hoa thành hai chữ SS, chỉ giữ hoa chữ đầu. */
const capital = (letter: string): string => { const [first = '', ...rest] = letter.toLocaleUpperCase('vi'); return first + rest.join('').toLocaleLowerCase('vi'); };
/** Viết hoa chữ đầu mỗi tiếng, còn lại viết thường: "NGUYỄN hà my" thành "Nguyễn Hà My". Sau dấu nháy và gạch nối cũng viết hoa, như H'Hen. */
export const properName = (text: string): string => tidy(text).toLocaleLowerCase('vi').replace(/(^|[ '-])(\p{L})/gu, (_, before: string, letter: string) => before + capital(letter)).normalize('NFC');
/** Bỏ khoảng trắng và số 0 ở đầu, viết hoa: "10 a1" thành "10A1", "08A" thành "8A". */
export const roomName = (text: string): string => tidy(text).replaceAll(' ', '').toLocaleUpperCase('vi').replace(/^0+(?=\d)/, '').normalize('NFC');

const NAME_LONGEST = 60, ROOM_LONGEST = 20;
/** Chỉ chữ Latinh: chữ Nga hay Hy Lạp nhìn giống hệt nhưng là chữ khác, em đó sẽ không gõ được tên mình. Mỗi chữ thêm tối đa một dấu rời, vì chữ của vài dân tộc như ơ̆ chưa có dạng liền. */
const LETTER = '(?:(?=\\p{L})\\p{Script=Latin}\\p{M}?)';
/** Dấu nháy và gạch nối có trong tên một số dân tộc, như H'Hen, Y-Moan. */
const NAME = new RegExp(`^${LETTER}+(?:(?: |'|-|' |- )${LETTER}+)*$`, 'u'), ROOM = new RegExp(`^\\d{1,2}(?:${LETTER}|\\d)*(?:[/.-](?:${LETTER}|\\d)+)*$`, 'u');
/** Vì sao họ tên này không dùng được, null là dùng được. Thêm hay sửa tên từng em cũng phải qua đây. */
export function nameFault(text: string): string | null {
  const name = tidy(text);
  if (!name) return 'chưa có họ tên.';
  if (name.length > NAME_LONGEST) return `họ tên dài quá ${NAME_LONGEST} chữ.`;
  // Xét đúng dạng sẽ lưu: vài chữ hiếm viết thường lại thì thêm dấu.
  const written = properName(name);
  if (NAME.test(written)) return null;
  return NAME.test(written.replace(/\p{N}+/gu, 'a')) || /^[\p{N} ]+$/u.test(name) ? 'họ tên không được có số.' : 'họ tên có ký tự lạ, chỉ dùng chữ cái.';
}

/** Từ tục có dấu thì mới tính: gõ không dấu thì "Dung", "Phuc" là tên thật. */
const RUDE = new Set('địt đụ đéo lồn cặc buồi đĩ điếm cứt đái ỉa chó vãi dâm hiếp fuck shit bitch dick porn sex hitler'.split(' '));
/** Chữ người ta hay gõ tạm để thử. */
const FILLER = new Set(['test', 'null', 'undefined', 'none', 'nan', 'admin', 'user', 'abc', 'xyz', 'asdf', 'qwerty', 'học sinh', 'họ tên', 'họ và tên', 'không có', 'chưa có', 'chưa rõ']);
/** Chỗ nên xem lại ở họ tên. Chỉ nhắc chứ không chặn, vì có thể là tên thật. */
export function nameDoubt(text: string): string | null {
  const name = tidy(text).toLocaleLowerCase('vi');
  if (name.split(/[ '-]/).some((word) => RUDE.has(word))) return 'có từ không phù hợp';
  return FILLER.has(name) ? 'không giống họ tên thật' : null;
}

/** Bỏ dấu, viết thường, chỉ giữ chữ cái và số. Chữ đ không có dạng tách dấu nên phải đổi riêng. */
export const plain = (text: string): string => text.normalize('NFD').toLowerCase().replaceAll('đ', 'd').replace(/[^a-z0-9]/g, '');

/** Màn Đăng nhập nhận tới 64 chữ, chừa chỗ cho phần số. */
const NAME_MOST = 40, INITIALS_MOST = 10;
/** Số ngắn cho dễ nhớ. Cứ trùng chừng này lần thì thêm một chữ số, nên bao giờ cũng tìm được tên trống. */
const DIGITS = 2, TRIES = 5;

/** Tên, chữ cái đầu của họ và tên đệm, rồi số ngẫu nhiên: Vũ Hoàng Long thành longvh20. Không có tên lớp, nên lên lớp hay chuyển lớp vẫn đúng.
 *  taken là mọi tên đã dùng trong trường. pick(n) cho một số từ 0 tới n - 1. */
export function usernameOf(displayName: string, taken: ReadonlySet<string>, pick: Pick): string {
  const words = tidy(displayName).split(' ').map(plain).filter(Boolean), initials = words.slice(0, -1).map((word) => word[0]).join('').slice(0, INITIALS_MOST);
  // Họ tên không có chữ Latinh nào thì gọi chung là hs, tức học sinh.
  const name = (words.at(-1) ?? 'hs').slice(0, NAME_MOST);
  for (let nth = 0; ; nth++) {
    const digits = DIGITS + Math.floor(nth / TRIES), username = `${name}${initials}${String(pick(10 ** digits)).padStart(digits, '0')}`;
    if (!taken.has(username)) return username;
  }
}

/** Không có 0, O, 1, l dễ nhầm khi chép từ giấy. Cũng không có nguyên âm, d và w: bộ gõ Telex hay VNI đang bật thì các chữ đó biến thành chữ có dấu, học sinh gõ đúng mà vẫn sai. */
const EASY = 'bcfghjkmnpqrstvxz23456789';
export const easyPassword = (length: number, pick: Pick): string => Array.from({ length }, () => EASY[pick(EASY.length)]).join('');

// ───────────── Kiểm tra danh sách ─────────────
const GRADE_LEAST = 5, GRADE_MOST = 12;

export interface Pupil { line: number; displayName: string; grade: number; className: string }

/** "8 a" và "8A" là một lớp. */
export const classKey = roomName;
/** Trường hay viết hoa cả họ tên, lần sau lại viết thường: vẫn là một em. */
export const pupilKey = (displayName: string, className: string): string => `${tidy(displayName).toLocaleLowerCase('vi')}/${classKey(className)}`;

type Fault = Omit<RosterProblem, 'line'>;
function faultsOf({ displayName, grade, className }: RosterRow): Fault[] {
  const wrongName = nameFault(displayName), level = tidy(grade), room = roomName(className), number = /^\d{1,2}$/.test(level) ? Number(level) : null, faults: Fault[] = [];
  const say = (column: Fault['column'], message: string): void => { faults.push({ column, message }); };
  if (wrongName) say('displayName', wrongName);
  if (!level) say('grade', 'chưa có khối.');
  else if (number !== null && number >= 1 && number < GRADE_LEAST) say('grade', `chưa hỗ trợ lớp ${number}.`);
  else if (number === null || number < GRADE_LEAST || number > GRADE_MOST) say('grade', `khối phải là số từ ${GRADE_LEAST} tới ${GRADE_MOST}.`);
  if (!room) say('className', 'chưa có lớp.');
  else if (!/^\d/.test(room)) say('className', 'tên lớp phải bắt đầu bằng số khối, ví dụ 8A hay 10A1.');
  else if (room.length > ROOM_LONGEST || !ROOM.test(room)) say('className', 'tên lớp không đúng, chỉ dùng chữ và số, ví dụ 8A, 10A1, 8/1.');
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
  return { problems, pupils: problems.length ? [] : rows.map(({ line, displayName, grade, className }) => ({ line, displayName: properName(displayName), grade: Number(tidy(grade)), className: roomName(className) })) };
}

// ───────────── So với những gì trường đang có ─────────────
export interface Enrolled { displayName: string; className: string; schoolYear: string }
export interface RosterPlan { classes: RosterClass[]; added: Pupil[]; warnings: RosterWarning[] }
const nameKey = (displayName: string): string => tidy(displayName).toLocaleLowerCase('vi');
/** Tên lớp luôn bắt đầu bằng khối. */
const gradeOf = (className: string): number => Number.parseInt(tidy(className), 10);

/** enrolled: học sinh trường đang có, của mọi năm học. */
export function planRoster(pupils: readonly Pupil[], enrolled: readonly Enrolled[], schoolYear: string): RosterPlan {
  const here = enrolled.filter((one) => one.schoolYear === schoolYear), known = new Set(here.map((one) => pupilKey(one.displayName, one.className)));
  const classes = new Map<string, RosterClass>(), added: Pupil[] = [], listed = new Set(pupils.map((one) => pupilKey(one.displayName, one.className)));
  for (const pupil of pupils) {
    const key = classKey(pupil.className), room = classes.get(key) ?? { name: roomName(pupil.className), grade: pupil.grade, added: 0, kept: 0 };
    classes.set(key, room);
    if (known.has(pupilKey(pupil.displayName, pupil.className))) room.kept++; else { room.added++; added.push(pupil); }
  }
  // Chỉ xét cùng khối: trong một năm học không ai chuyển từ lớp 8 sang lớp 11. Em cùng tên ở lớp khác mà vẫn có mặt trong tệp thì rõ ràng là hai em. Vắng mặt thì có thể là chính em đó vừa chuyển lớp.
  const elsewhere = new Map(here.filter((one) => !listed.has(pupilKey(one.displayName, one.className))).map((one) => [`${gradeOf(one.className)}/${nameKey(one.displayName)}`, one.className]));
  const warnings: RosterWarning[] = added.flatMap(({ line, displayName, grade }) => { const room = elsewhere.get(`${grade}/${nameKey(displayName)}`); return room === undefined ? [] : [{ line, message: `Dòng ${line}: ${displayName} đã có tài khoản ở lớp ${room}. Nếu em chuyển lớp thì đừng tạo thêm.` }]; });
  for (const { line, displayName } of added) { const doubt = nameDoubt(displayName); if (doubt) warnings.push({ line, message: `Dòng ${line}: họ tên "${displayName}" ${doubt}. Xem lại trước khi tạo.` }); }
  const fresh = new Set(added.map(({ displayName }) => nameKey(displayName))), years = new Map<string, Set<string>>();
  for (const one of enrolled) if (one.schoolYear !== schoolYear && fresh.has(nameKey(one.displayName))) years.set(one.schoolYear, (years.get(one.schoolYear) ?? new Set()).add(nameKey(one.displayName)));
  for (const [year, same] of [...years].sort()) warnings.unshift({ line: null, message: `${same.size} học sinh trùng họ tên với học sinh đã có ở năm học ${year}. Tạo tiếp thì mỗi em có hai tài khoản. Xem lại năm học đang chọn.` });
  return { added, warnings, classes: [...classes.values()].sort((a, b) => a.grade - b.grade || a.name.localeCompare(b.name, 'vi', { numeric: true })) };
}
