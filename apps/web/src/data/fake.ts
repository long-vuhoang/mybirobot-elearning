/** API giả của giai đoạn 1: ba học sinh mẫu, tiến độ lưu trong trình duyệt để tải lại trang không mất. */
import type { AccountSlip, AuditAction, AuditEntry, Course, Intro, LessonRef, Level, Me, Progress, Review, RobotLooks, SchoolClass, SchoolStudent, Settings, Step, StepAttempt, Submission, SubmissionPayload, TheoryLesson } from 'contracts';
import { checkRoster, easyPassword, nameFault, plain, planRoster, properName, tidy, usernameOf } from 'contracts/roster';
import { attemptXps, chapterScore, levelOfGrade, REVIEW_QUESTIONS, scoreLabel, starXp, stepsToRedo, stepXps } from 'scoring';
import { ApiFailure, type Api, type Group } from './api.ts';
import { isLab, lessonsOf, shortName } from './course.ts';
import { answerFake, correctIn, type FakeQuestion, type FakeReview, lendersOf, lessonOfQuestion, pickFake, questionFake, questionsIn } from './fakeReview.ts';
import { gradeFake, type VerifyFile } from './fakeVerify.ts';
import { fakeClassmates, mondayOf, rankRows } from './rank.ts';
import { dayOf, shiftDay, streakOf } from './streak.ts';
import { addPoll, answerPoll, copyPoll, deleteOther, drawPoll, editPoll, type FakePoll, nextPoll, pollAt, pollOf, pollResult, samplePoll, switchPoll } from './fakePolls.ts';
import { classmates, classReport, effectReport, type Learner, learnerOf, madeUpOpinions, opinionReport, studentReport } from './fakeReports.ts';
import { type DemoUser, doneOnTour, isTour, openOnTour, TOUR_USERS } from './tours.ts';

interface Sample extends DemoUser { next: string; step: number }
export const DEMO_USERS: Sample[] = [
  { name: 'Trần Minh An', username: 'minhan.5a', className: '5A', grade: 5, level: 'lop5', next: 'lop5.c2.b2', step: 1 },
  { name: 'Nguyễn Hà My', username: 'hamy.8a', className: '8A', grade: 8, level: 'thcs', next: 'thcs.c2.b2', step: 2 },
  { name: 'Lê Quang Huy', username: 'quanghuy.11b', className: '11B', grade: 11, level: 'thpt', next: 'thpt.c4.b3', step: 0 },
];
const USERS: readonly (DemoUser | Sample)[] = [...DEMO_USERS, ...TOUR_USERS];
export const DEMO_SCHOOL = 'THU';
/** Quản trị của trường mẫu. Không có lớp nên không nằm chung danh sách với học sinh. */
export const FAKE_ADMIN = { name: 'Quản trị trường', username: 'quantri' };
type Admin = typeof FAKE_ADMIN;
/** Ba học sinh mẫu coi như được nhập từ năm học này. */
const DEMO_YEAR = '2026-2027';
/** Học sinh do quản trị mẫu nhập từ Excel. Đăng nhập được như học sinh thật. */
interface Pupil { name: string; username: string; className: string; grade: number; schoolYear: string }
/** Những gì quản trị mẫu đã sửa, theo tên đăng nhập. Áp lên cả ba học sinh mẫu. */
type Edit = Partial<Pick<Pupil, 'name' | 'className' | 'grade' | 'schoolYear'>> & { locked?: boolean; deleted?: true };
/** Một dòng nhật ký của bản mẫu. who là tên đăng nhập. */
interface Noted { at: string; action: AuditAction; who?: string; count?: number; /** Tên lớp. */ room?: string; /** Mã phiếu của trường. */ poll?: string }
const KEY = 'mybirobot.ban-duyet';
const DELAY_MS = 120;

interface Learned {
  /** Bài đã xong và số sao, null nếu bài không có sao. */
  done: Record<string, number | null>;
  steps: Record<string, number>;
  /** Những ngày đã học. */
  days: string[];
  /** Mọi lượt trả lời theo từng bài, cũ trước mới sau. XP tính lại từ đây. */
  attempts: Record<string, Pick<StepAttempt, 'stepId' | 'answer' | 'correct' | 'usedHint'>[]>;
  /** XP kiếm được theo ngày, vì bảng xếp hạng tính theo tuần. */
  xp: Record<string, number>;
  /** Các lần ôn theo từng chương, cũ trước mới sau. */
  reviews?: Record<string, FakeReview[]>;
}
interface Saved { user: string | null; settings: Record<string, Settings>; learned: Record<string, Learned>; /** Học sinh đang phải đặt mật khẩu mới. */ mustChange?: string | null; /** Mã băm mật khẩu từng học sinh đã tự đặt. Chưa có thì vẫn là mật khẩu nhà trường phát. */ passwords?: Record<string, string>; /** Phần làm quen đã xem. Chưa có thì coi như xem hết: học sinh mẫu vào bằng nút lớp mẫu là thấy ngay web. */ seen?: Record<string, Intro[]>; /** Bộ trang trí robot của từng học sinh. */ robots?: Record<string, RobotLooks>; pupils?: Pupil[]; /** Mã băm mật khẩu ban đầu trên phiếu của học sinh nhập từ Excel. */ given?: Record<string, string>; edits?: Record<string, Edit>; audit?: Noted[]; /** Mã những lớp đang mở phiếu ý kiến. */ surveys?: string[]; /** Những chương đã hỏi ý kiến từng em. */ asked?: Record<string, string[]>; /** Số phiếu giống hệt nhau. Không có tên ai, như máy chủ. */ opinions?: Record<string, number>; /** Phiếu của trường, mới trước. */ polls?: FakePoll[]; /** polls đã gồm phiếu mẫu, hoặc quản trị mẫu đã xóa phiếu mẫu. */ sampled?: true }
/** Mật khẩu "nhà trường phát" của ba học sinh mẫu. Đổi rồi thì hết dùng được, như máy chủ thật. */
export const HANDED_OUT = 'lan-dau';
/** Ba nút lớp mẫu gửi mật khẩu này: vào thẳng, không phụ thuộc học sinh mẫu đang có mật khẩu gì. */
export const DEMO_ENTRY = '(nút lớp mẫu)';
/** Người thử có thể gõ mật khẩu mình hay dùng, nên không cất nguyên chữ. */
const hashOf = async (username: string, password: string): Promise<string> => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${username}/${password}`)))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
interface Content { version: string; course(level: Level): Promise<Course>; lesson(id: string): Promise<TheoryLesson>; verify(id: string): Promise<VerifyFile> }

const isWritten = ({ kind, status }: LessonRef): boolean => kind === 'theory' && status === 'ready';
const sum = (amounts: Record<string, number>): number => Object.values(amounts).reduce((total, amount) => total + amount, 0);

/** Máy chủ thật sẽ tính như vậy: bài chưa xong đầu tiên là bài đang học, các bài sau khóa. */
export function progressOf(course: Course, { done, steps, days, xp, attempts, reviews = {} }: Learned, stepsOf: (id: string) => Step[], contentVersion: string, today: string, /** Những bài đang mở. Bài đầu là bài đang học. */ opened = lessonsOf(course).filter((lesson) => !(lesson.id in done)).slice(0, 1), /** Những chương đã hỏi ý kiến. null khi lớp không mở phiếu. */ asked: readonly string[] | null = null): Progress {
  const finished = asked && course.chapters.filter((chapter) => chapter.lessons.some(({ id, kind }) => kind === 'review' && id in done)).at(-1)?.id;
  const next = opened[0], lessons = lessonsOf(course), reviewing = next?.kind === 'review';
  const open = reviewing ? reviews[course.chapters.find((chapter) => chapter.lessons.includes(next))!.id]?.find((review) => !review.done) : undefined;
  const at = !next ? 0 : reviewing ? Math.min(Object.keys(open?.answers ?? {}).length, REVIEW_QUESTIONS - 1) : steps[next.id] ?? 0;
  const nextSteps = next ? stepsOf(next.id) : [], best = next ? stepXps(nextSteps, attempts[next.id] ?? []) : {};
  return {
    level: course.level, contentVersion,
    next: next ? { lessonId: next.id, stepIndex: at, steps: reviewing ? REVIEW_QUESTIONS : nextSteps.length || 1, skipped: nextSteps.slice(0, at).filter((step) => !best[step.id]).map((step) => step.id) } : null,
    streak: streakOf(days, today),
    xp: sum(xp),
    lessons: Object.fromEntries(lessons.map((lesson) => [lesson.id, { status: lesson.id in done ? 'done' : opened.includes(lesson) ? 'current' : 'locked', stars: done[lesson.id] ?? null }])),
    chapters: Object.fromEntries(course.chapters.map((chapter) => {
      const labs = chapter.lessons.filter(isLab);
      const finished = (reviews[chapter.id] ?? []).filter((review) => review.done), correct = finished.length ? Math.max(...finished.map(correctIn)) : null;
      const stars = labs.reduce((sum, lab) => sum + (done[lab.id] ?? 0), 0), maxStars = labs.length * 3, score = maxStars ? chapterScore({ correct, questions: REVIEW_QUESTIONS, stars, maxStars }) : null, numbers = course.level !== 'lop5';
      return [chapter.id, { correct: numbers ? correct : null, questions: REVIEW_QUESTIONS, stars, maxStars, score: numbers ? score : null, label: scoreLabel(course.level, score) }];
    })),
    survey: finished && !asked.includes(finished) ? finished : null,
  };
}

/** viewer: tên đăng nhập của học sinh đang hiện trên trang, undefined khi chưa biết. Các tab dùng chung một lần đăng nhập, nên người đang đăng nhập có thể đã là bạn khác. */
export function createFakeApi(content: Content, viewer: () => string | undefined = () => undefined): Api {
  const read = (): Saved => {
    try { return JSON.parse(localStorage.getItem(KEY) ?? '') as Saved; } catch { return { user: null, settings: {}, learned: {} }; }
  };
  const write = (change: (saved: Saved) => void): void => { const saved = read(); change(saved); localStorage.setItem(KEY, JSON.stringify(saved)); };
  /** Học sinh của trường mẫu, sau những gì quản trị đã sửa. */
  const members = (): (Pupil & { locked: boolean })[] => { const { pupils = [], edits = {} } = read(); return [...DEMO_USERS.map(({ name, username, className, grade }) => ({ name, username, className, grade, schoolYear: DEMO_YEAR })), ...pupils].filter(({ username }) => !edits[username]?.deleted).map((one) => ({ locked: false, ...one, ...edits[one.username] })); };
  /** Em bị khóa coi như không có, nên không đăng nhập được và đang vào cũng phải ra. */
  const findUser = (username: string | null): DemoUser | Sample | undefined => {
    const member = members().find((one) => one.username === username), sample = USERS.find((user) => user.username === username);
    if (read().edits?.[username ?? '']?.deleted) return undefined;
    return member ? (member.locked ? undefined : { ...sample, ...member, level: levelOfGrade(member.grade) }) : sample;
  };
  const findAccount = (username: string | null): DemoUser | Sample | Admin | undefined => (username === FAKE_ADMIN.username ? FAKE_ADMIN : findUser(username));
  /** Xóa mọi thứ của học sinh này, kể cả những gì các màn tự nhớ trong máy: bài làm nháp, robot lắp dở, kỷ lục trò chơi. Giữ cài đặt nền và cỡ chữ. */
  const startOver = (username: string): void => {
    for (const store of [localStorage, sessionStorage]) for (const key of Object.keys(store)) if (key !== KEY && key.startsWith('mybirobot.') && `${key}.`.includes(`.${username}.`)) store.removeItem(key);
    write((saved) => { saved.user = username; saved.mustChange = null; delete saved.learned[username]; saved.seen = { ...saved.seen, [username]: [] }; saved.robots = Object.fromEntries(Object.entries(saved.robots ?? {}).filter(([one]) => one !== username)); });
  };
  const reply = <T>(value: T): Promise<T> => new Promise((resolve) => setTimeout(() => resolve(value), DELAY_MS));
  /** Người đang đăng nhập, học sinh hay quản trị. */
  const account = () => {
    const user = findAccount(read().user), expected = viewer();
    // Không từ chối thì bài làm của bạn này ghi vào tài khoản của bạn kia.
    if (!user || (expected !== undefined && expected !== user.username)) throw new ApiFailure('UNAUTHENTICATED', 'Cần đăng nhập lại.');
    return user;
  };
  const student = () => { const user = account(); if (!('level' in user)) throw new ApiFailure('FORBIDDEN', 'Phần này chỉ dành cho học sinh.'); return user; };
  const settingsOf = (username: string): Settings => ({ theme: 'dark', textSize: 'normal', motion: 'full', sound: 'on', ...read().settings[username] });
  const meOf = (user: DemoUser | Admin): Me => ({
    id: user.username, displayName: user.name, username: user.username, role: 'level' in user ? 'student' : 'school_admin', school: { code: DEMO_SCHOOL, name: 'Trường dùng thử' },
    class: 'level' in user ? { id: user.className, name: user.className, grade: user.grade, level: user.level } : null, settings: settingsOf(user.username), mustChangePassword: read().mustChange === user.username, seen: read().seen?.[user.username] ?? ['welcome', 'tour'],
  });
  const learnedOf = async (user: DemoUser | Sample): Promise<{ course: Course; learned: Learned }> => {
    const course = await content.course(user.level), saved = read().learned[user.username];
    // Tiến độ lưu từ bản web cũ chưa có đủ các phần.
    if (saved) return { course, learned: { ...saved, days: saved.days ?? [], attempts: saved.attempts ?? {}, xp: saved.xp ?? {} } };
    if (!('next' in user)) return { course, learned: { done: {}, steps: {}, days: [], attempts: {}, xp: {} } };
    // Học sinh mẫu đã học hai ngày trước, nên trả lời đúng một câu là thấy chuỗi lên 3.
    const today = dayOf(new Date()), days = [shiftDay(today, -2), shiftDay(today, -1)];
    const lessons = lessonsOf(course), before = lessons.slice(0, Math.max(0, lessons.findIndex((l) => l.id === user.next)));
    // Những câu phía trước câu đang dở coi như đã trả lời đúng, nếu không học hết bài lại bị bảo làm lại chúng.
    const attempts = user.step ? { [user.next]: (await content.lesson(user.next)).steps.slice(0, user.step).map(({ id }) => ({ stepId: id, answer: 0, correct: true, usedHint: false })) } : {};
    return { course, learned: { done: Object.fromEntries(before.map((l) => [l.id, isLab(l) ? 2 : null])), steps: { [user.next]: user.step }, days, attempts, xp: {} } };
  };
  // Đọc, sửa, ghi lần lượt từng việc. Bỏ qua một câu gửi lượt trả lời và bước mới cùng lúc, chạy chen nhau thì mất một trong hai.
  let queue: Promise<void> = Promise.resolve();
  const update = (change: (learned: Learned) => void): Promise<void> => {
    const turn = queue.then(async () => {
      const user = student(), { learned } = await learnedOf(user);
      change(learned);
      write((saved) => { saved.learned[user.username] = learned; });
    });
    queue = turn.catch(() => undefined);
    return turn;
  };
  const studyToday = (learned: Learned): void => { const today = dayOf(new Date()); if (!learned.days.includes(today)) learned.days.push(today); };
  const earn = (learned: Learned, amount: number): void => { const today = dayOf(new Date()); if (amount > 0) learned.xp[today] = (learned.xp[today] ?? 0) + amount; };
  const progress = async (): Promise<Progress> => {
    const user = student(), { course, learned } = await learnedOf(user), tour = isTour(user.username), opened = tour ? openOnTour(course, learned.done) : undefined, next = opened ? opened[0] : lessonsOf(course).find((lesson) => !(lesson.id in learned.done));
    const steps = next && isWritten(next) ? (await content.lesson(next.id)).steps : [];
    return progressOf(course, tour ? { ...learned, done: doneOnTour(course, learned.done) } : learned, () => steps, content.version, dayOf(new Date()), opened, askedOf(user.username));
  };
  const roomOf = (username: string): string | null => { const member = members().find((one) => one.username === username); return member ? roomId(member) : null; };
  const allPolls = (): FakePoll[] => { const { polls = [], sampled } = read(); return sampled ? polls : [...polls, samplePoll({ few: sampleRoom('5A'), many: sampleRoom('8A') })]; };
  const keepPolls = (change: (polls: FakePoll[]) => FakePoll[]): void => { const polls = change(allPolls()); write((saved) => { saved.polls = polls; saved.sampled = true; }); };
  const askedOf = (username: string): readonly string[] | null => { const { surveys = [], asked = {} } = read(), member = members().find((one) => one.username === username); return member && surveys.includes(roomId(member)) ? asked[username] ?? [] : null; };
  const isPassword = async (username: string, password: string): Promise<boolean> => { const own = read().passwords?.[username]; if (own) return own === await hashOf(username, password); const given = read().given?.[username]; return given ? given === await hashOf(username, password) : password === HANDED_OUT; };
  /** Lần ôn của học sinh đang đăng nhập, theo mã. */
  const reviewAt = ({ reviews = {} }: Learned, id: string): { chapterId: string; review: FakeReview } => {
    for (const [chapterId, all] of Object.entries(reviews)) { const review = all.find((one) => one.id === id); if (review) return { chapterId, review }; }
    throw new ApiFailure('NOT_FOUND', 'Không tìm thấy lần ôn này.');
  };
  const questionsOf = async (lessonIds: readonly string[]): Promise<FakeQuestion[]> => (await Promise.all(lessonIds.map(async (id) => questionsIn(id, (await content.lesson(id)).steps)))).flat();
  // ───────────── Quản trị trường mẫu ─────────────
  const mustManage = (): void => { if ('level' in account()) throw new ApiFailure('FORBIDDEN', 'Phần này chỉ dành cho quản trị của trường.'); };
  const pick = (below: number): number => crypto.getRandomValues(new Uint32Array(1))[0]! % below;
  const nameOf = (typed: string): string => { const fault = nameFault(typed); if (fault) throw new ApiFailure('INVALID', fault[0]!.toUpperCase() + fault.slice(1)); return properName(typed); };
  const note = (action: AuditAction, more: Pick<Noted, 'who' | 'count' | 'room' | 'poll'> = {}): void => write((saved) => { saved.audit = [...saved.audit ?? [], { at: new Date().toISOString(), action, ...more }]; });
  /** Dấu gạch chéo như ở lớp 8/1 không nằm được trong địa chỉ trang. */
  const roomId = ({ className, schoolYear }: Pick<Pupil, 'className' | 'schoolYear'>): string => `${schoolYear}-${className.replaceAll('/', '~')}`;
  const studentOf = (one: Pupil & { locked: boolean }): SchoolStudent => { const { passwords = {}, given = {} } = read(); return { id: one.username, displayName: one.name, username: one.username, class: { id: roomId(one), name: one.className }, onFirstPassword: one.username in given && !(one.username in passwords), locked: one.locked }; };
  /** Bản mẫu không có lớp trống: lớp là do học sinh mà có. */
  const rooms = (): SchoolClass[] => {
    const all = new Map<string, SchoolClass>();
    for (const one of members()) { const id = roomId(one), room = all.get(id) ?? { id, name: one.className, grade: one.grade, schoolYear: one.schoolYear, students: 0, onFirstPassword: 0, surveyOpen: !!read().surveys?.includes(id) }; all.set(id, { ...room, students: room.students + 1, onFirstPassword: room.onFirstPassword + Number(studentOf(one).onFirstPassword) }); }
    return [...all.values()].sort((a, b) => b.schoolYear.localeCompare(a.schoolYear) || a.grade - b.grade || a.name.localeCompare(b.name, 'vi', { numeric: true }));
  };
  const sampleRoom = (className: string): string => roomId({ className, schoolYear: DEMO_YEAR });
  /** Mọi em của một lớp với kết quả học. Lớp mẫu thì thêm các bạn bịa. Em bị khóa không tính, trừ khi đang xem đúng em đó: also. */
  const learnersIn = async ({ id, grade }: SchoolClass, also?: string): Promise<{ course: Course; learners: Learner[] }> => {
    const course = await content.course(levelOfGrade(grade)), today = dayOf(new Date()), monday = mondayOf(today), learners: Learner[] = [];
    for (const one of members().filter((member) => (!member.locked || member.username === also) && roomId(member) === id)) {
      const { learned: { done, days, attempts, reviews = {} } } = await learnedOf({ ...DEMO_USERS.find(({ username }) => username === one.username), ...one, level: levelOfGrade(one.grade) }), guesses = new Set<string>();
      for (const lesson of Object.keys(attempts)) for (const step of (await content.lesson(lesson)).steps) if (step.guess) guesses.add(`${lesson}/${step.id}`);
      learners.push(learnerOf({ id: one.username, name: one.name, room: id, signedIn: !studentOf(one).onFirstPassword }, course, { done, days, attempts, reviews: Object.fromEntries(Object.entries(reviews).flatMap(([chapter, all]) => { const finished = all.filter((review) => review.done); return finished.length ? [[chapter, Math.max(...finished.map(correctIn))]] : []; })) }, guesses, today, monday));
    }
    return { course, learners: [...learners, ...(DEMO_USERS.some(({ className }) => sampleRoom(className) === id) ? classmates(id, course, Math.round((Date.parse(today) - Date.parse(monday)) / 86_400_000)) : [])] };
  };
  const groupAt = async (group: Group): Promise<{ course: Course; rooms: SchoolClass[]; learners: Learner[] }> => {
    const found = 'classId' in group ? [roomAt(group.classId)] : rooms().filter(({ schoolYear, grade }) => schoolYear === group.year && grade === group.grade);
    if (!found.length) throw new ApiFailure('NOT_FOUND', 'Không tìm thấy lớp nào.');
    const all = await Promise.all(found.map((room) => learnersIn(room)));
    return { course: all[0]!.course, rooms: found, learners: all.flatMap(({ learners }) => learners) };
  };
  const roomAt = (id: string): SchoolClass => { const room = rooms().find((one) => one.id === id); if (!room) throw new ApiFailure('NOT_FOUND', 'Không tìm thấy lớp này.'); return room; };
  const memberAt = (id: string): Pupil & { locked: boolean } => { const member = members().find((one) => one.username === id); if (!member) throw new ApiFailure('NOT_FOUND', 'Không tìm thấy học sinh này.'); return member; };
  const byCalledName = (a: SchoolStudent, b: SchoolStudent): number => { const [called, other] = [a, b].map(({ displayName }) => displayName.slice(displayName.lastIndexOf(' ') + 1)) as [string, string]; return called.localeCompare(other, 'vi') || a.displayName.localeCompare(b.displayName, 'vi'); };
  /** Mật khẩu mới cho một em. Mật khẩu em tự đặt thì bỏ. */
  const newSlip = async ({ name, username, className }: Pupil): Promise<AccountSlip> => {
    const password = easyPassword(8, pick), hash = await hashOf(username, password);
    write((saved) => { saved.given = { ...saved.given, [username]: hash }; delete saved.passwords?.[username]; });
    return { studentId: username, displayName: name, className, username, password };
  };
  const enroll = (one: Omit<Pupil, 'username'>): Promise<AccountSlip> => {
    const pupil = { ...one, username: usernameOf(one.name, new Set([...USERS, ...members()].map(({ username }) => username)), pick) };
    write((saved) => { saved.pupils = [...saved.pupils ?? [], pupil]; });
    return newSlip(pupil);
  };
  /** Những bài nộp từ lúc mở trang. */
  const submissions = new Map<string, Submission>();

  return {
    async login({ schoolCode, username, password }) {
      const user = findAccount(username.trim().toLowerCase());
      await reply(null);
      const byButton = password === DEMO_ENTRY;
      if (!user || schoolCode.trim().toUpperCase() !== DEMO_SCHOOL || !(byButton || await isPassword(user.username, password))) throw new ApiFailure('INVALID', 'Mã trường, tên đăng nhập hoặc mật khẩu chưa đúng.');
      // Tài khoản demo: mỗi lần bấm vào là học sinh mới tinh, để buổi giới thiệu nào cũng chạy từ đầu.
      if (byButton && isTour(user.username)) { startOver(user.username); return meOf(user); }
      write((saved) => { saved.user = user.username; const first = !byButton && !saved.passwords?.[user.username]; saved.mustChange = first ? user.username : null; if (first) saved.seen = { ...saved.seen, [user.username]: [] }; });
      return meOf(user);
    },
    async logout() { write((saved) => { saved.user = null; }); return reply(undefined); },
    async me() { const user = findAccount(read().user); return user ? meOf(user) : null; },
    async saveSettings(settings) {
      const user = account(), merged = { ...settingsOf(user.username), ...settings };
      write((saved) => { saved.settings[user.username] = merged; });
      return reply(merged);
    },
    async changePassword({ current, next }) {
      const { username } = account();
      await reply(null);
      if (next.length < 8) throw new ApiFailure('INVALID', 'Mật khẩu mới cần ít nhất 8 ký tự.');
      if (!(await isPassword(username, current))) throw new ApiFailure('INVALID', 'Mật khẩu hiện tại chưa đúng.');
      if (next === current) throw new ApiFailure('INVALID', 'Mật khẩu mới phải khác mật khẩu hiện tại.');
      const hash = await hashOf(username, next);
      write((saved) => { saved.mustChange = null; saved.passwords = { ...saved.passwords, [username]: hash }; });
    },
    async markSeen(intro) { const { username } = student(); write((saved) => { const seen = saved.seen?.[username] ?? ['welcome', 'tour']; if (!seen.includes(intro)) saved.seen = { ...saved.seen, [username]: [...seen, intro] }; }); return reply(undefined); },
    async robots() { return reply(read().robots?.[student().username] ?? { biped: null, arms: null }); },
    async saveRobot(name, look) { const { username } = student(); write((saved) => { saved.robots = { ...saved.robots, [username]: { biped: null, arms: null, ...saved.robots?.[username], [name]: look } }; }); return reply(undefined); },
    progress,
    async rank() {
      const user = student(), { learned } = await learnedOf(user), week = mondayOf(dayOf(new Date()));
      const xp = sum(Object.fromEntries(Object.entries(learned.xp).filter(([day]) => day >= week)));
      return reply({ week, rows: rankRows([...fakeClassmates(user.className, week), { name: shortName(user.name), xp, me: true }]) });
    },
    async saveStep(lessonId, stepIndex) { await update((learned) => { if (!(lessonId in learned.done)) learned.steps[lessonId] = stepIndex; }); return reply(undefined); },
    async sendAttempts(lessonId: string, attempts: StepAttempt[]) {
      const { steps } = await content.lesson(lessonId);
      let worth = 0, gained = 0, xp = 0;
      await update((learned) => {
        const before = learned.attempts[lessonId] ?? [], after = [...before, ...attempts.map(({ stepId, answer, correct, usedHint }) => ({ stepId, answer, correct, usedHint }))];
        learned.attempts[lessonId] = after;
        worth = attemptXps(steps, after).slice(before.length).reduce((total, amount) => total + amount, 0);
        // Bài đã xong thì chỉ là ôn lại, không cộng XP thật.
        gained = lessonId in learned.done ? 0 : sum(stepXps(steps, after)) - sum(stepXps(steps, before));
        earn(learned, gained);
        xp = sum(learned.xp);
        if (attempts.some((attempt) => attempt.correct)) studyToday(learned);
      });
      return reply({ worth, gained, xp });
    },
    async completeLesson(lessonId) {
      const written = lessonsOf(await content.course(student().level)).some((ref) => ref.id === lessonId && isWritten(ref)), lesson = written ? await content.lesson(lessonId) : null;
      let redo: string[] = [];
      await update((learned) => {
        redo = lesson && !(lessonId in learned.done) ? stepsToRedo(lesson, learned.attempts[lessonId] ?? []) : [];
        // Chưa qua mà thoát ra thì lần sau vào lại ở câu đầu tiên phải làm lại.
        if (lesson && redo.length) learned.steps[lessonId] = lesson.steps.findIndex((step) => step.id === redo[0]); else learned.done[lessonId] ??= null;
      });
      return reply({ redo, progress: await progress() });
    },
    // Bài xong khi có ít nhất một sao, giữ lần cao nhất.
    async submitLab(lessonId: string, payload: SubmissionPayload, clientStars: number) {
      const graded = payload.kind === 'verify' ? gradeFake(await content.verify(lessonId), payload) : { status: 'provisional' as const, stars: clientStars, message: '' }, { stars } = graded;
      let gained = 0;
      await update((learned) => {
        const best = learned.done[lessonId] ?? 0;
        studyToday(learned);
        gained = starXp(best, stars);
        earn(learned, gained);
        if (stars > 0) learned.done[lessonId] = Math.max(best, stars);
      });
      const submission: Submission = { id: crypto.randomUUID(), lessonId, ...graded, gained, createdAt: new Date().toISOString() };
      submissions.set(submission.id, submission);
      return reply(submission);
    },
    // API giả không chấm thật: lần hỏi đầu tiên là báo đã chấm xong với đúng số sao đó, để xem được màn Đang chấm lại.
    async submission(id) {
      student();
      const submission = submissions.get(id);
      if (!submission) throw new ApiFailure('NOT_FOUND', 'Không tìm thấy bài nộp này.');
      return reply({ ...submission, status: 'verified' });
    },
    async startReview(chapterId) {
      const all = await questionsOf(lendersOf(await content.course(student().level), chapterId).map(({ id }) => id)), byId = new Map(all.map((question) => [question.id, question]));
      let open: FakeReview | undefined;
      await update((learned) => {
        const before = learned.reviews?.[chapterId] ?? [];
        // Bài vừa bỏ một câu của lần ôn dở thì mở lần mới, như máy chủ.
        open = before.find((review) => !review.done && review.questionIds.every((id) => byId.has(id)));
        if (open) return;
        open = { id: crypto.randomUUID(), questionIds: pickFake(all.slice(0, 2 * REVIEW_QUESTIONS), REVIEW_QUESTIONS, before.at(-1)?.questionIds ?? []), answers: {}, done: false };
        learned.reviews = { ...learned.reviews, [chapterId]: [...before.filter((review) => review.done), open] };
      });
      const { id, questionIds, answers } = open!;
      return reply<Review>({ id, chapterId, questions: questionIds.map((key) => questionFake(byId.get(key)!)), answered: questionIds.flatMap((key) => answers[key] ?? []) });
    },
    async answerReview(reviewId, questionId, answer) {
      const question = (await questionsOf([lessonOfQuestion(questionId)])).find(({ id }) => id === questionId)!, result = answerFake(question, answer);
      let kept = result;
      await update((learned) => { kept = reviewAt(learned, reviewId).review.answers[questionId] ??= result; });
      return reply(kept);
    },
    async finishReview(reviewId) {
      const user = student(), course = await content.course(user.level);
      let correct = 0, missed = new Set<string>();
      await update((learned) => {
        const { chapterId, review } = reviewAt(learned, reviewId);
        if (Object.keys(review.answers).length < review.questionIds.length) throw new ApiFailure('INVALID', 'Còn câu chưa trả lời.');
        review.done = true;
        correct = correctIn(review);
        missed = new Set(Object.values(review.answers).filter((answer) => !answer.correct).map(({ questionId }) => lessonOfQuestion(questionId)));
        learned.done[course.chapters.find(({ id }) => id === chapterId)!.lessons.find(({ kind }) => kind === 'review')!.id] ??= null;
      });
      return reply({ correct: user.level === 'lop5' ? null : correct, weakLessons: lessonsOf(course).filter(({ id }) => missed.has(id)).map(({ id }) => id), progress: await progress() });
    },
    async sendOpinion(chapterId, opinion) {
      const { username } = student(), asked = askedOf(username), member = members().find((one) => one.username === username);
      if (!asked || !member) throw new ApiFailure('FORBIDDEN', 'Lớp hiện không mở phiếu ý kiến.');
      if (!asked.includes(chapterId)) write((saved) => {
        saved.asked = { ...saved.asked, [username]: [...asked, chapterId] };
        if (!opinion) return;
        const same = [roomId(member), chapterId, opinion.fit, opinion.liking, opinion.more, opinion.helps].join('|');
        saved.opinions = { ...saved.opinions, [same]: (saved.opinions?.[same] ?? 0) + 1 };
      });
      return reply(undefined);
    },
    // Cùng luật với máy chủ, vì dùng chung contracts/roster. Khác ở chỗ học sinh nằm trong trình duyệt này.
    async importRoster({ schoolYear, save, confirmed, rows }) {
      mustManage();
      await reply(null);
      const { problems, pupils } = checkRoster(rows);
      if (problems.length) return { problems, warnings: [], classes: [], slips: [] };
      const now = members(), enrolled = now.map((one) => ({ displayName: one.name, className: one.className, schoolYear: one.schoolYear }));
      const { added, warnings, classes } = planRoster(pupils, enrolled, schoolYear);
      if (!save || !added.length || (warnings.length && !confirmed)) return { problems, warnings, classes, slips: [] };
      const slips: AccountSlip[] = [];
      for (const { displayName, className, grade } of added) slips.push(await enroll({ name: displayName, className, grade, schoolYear }));
      note('roster', { count: slips.length });
      return { problems, warnings, classes, slips };
    },
    async schoolClasses() { mustManage(); return reply(rooms()); },
    async schoolOverview(year) {
      mustManage();
      const { learned, passwords = {}, given = {} } = read(), week = mondayOf(dayOf(new Date())), here = members().filter((one) => one.schoolYear === year), waits = ({ username }: Pupil): boolean => username in given && !(username in passwords);
      return reply({ classes: rooms().filter((room) => room.schoolYear === year).length, students: here.length, signedIn: here.filter((one) => !waits(one)).length, activeThisWeek: here.filter(({ username }) => learned[username]?.days?.some((day) => day >= week)).length });
    },
    async studentsIn(classId) { mustManage(); roomAt(classId); return reply(members().filter((one) => roomId(one) === classId).map(studentOf).sort(byCalledName)); },
    async findStudents(text) {
      mustManage();
      const wanted = plain(text);
      return reply(wanted.length < 2 ? [] : members().filter((one) => plain(one.name).includes(wanted) || plain(one.username).includes(wanted)).map(studentOf).sort(byCalledName).slice(0, 50));
    },
    async schoolStudent(id) { mustManage(); return reply(studentOf(memberAt(id))); },
    async addStudent({ displayName, classId }) { mustManage(); const { name: className, grade, schoolYear } = roomAt(classId), name = nameOf(displayName); await reply(null); const slip = await enroll({ name, className, grade, schoolYear }); note('add', { who: slip.username }); return slip; },
    async changeStudent(id, { displayName, classId, locked }) {
      mustManage();
      const now = memberAt(id), { username } = now, room = classId === undefined ? undefined : roomAt(classId), edit: Edit = { ...(displayName !== undefined && { name: nameOf(displayName) }), ...(room && { className: room.name, grade: room.grade, schoolYear: room.schoolYear }), ...(locked !== undefined && { locked }) };
      write((saved) => { saved.edits = { ...saved.edits, [username]: { ...saved.edits?.[username], ...edit } }; });
      if (edit.name !== undefined && edit.name !== now.name) note('rename', { who: username });
      if (room && room.id !== roomId(now)) note('move', { who: username });
      if (locked !== undefined && locked !== now.locked) note(locked ? 'lock' : 'unlock', { who: username });
      return reply(studentOf(memberAt(id)));
    },
    async resetPassword(id) { mustManage(); await reply(null); const slip = await newSlip(memberAt(id)); note('reset_password', { who: id }); return slip; },
    async deleteStudent(id, displayName) {
      mustManage();
      await reply(null);
      if (tidy(displayName).toLowerCase() !== tidy(memberAt(id).name).toLowerCase()) throw new ApiFailure('INVALID', 'Họ tên gõ lại chưa đúng. Chưa xóa gì.');
      write((saved) => { saved.pupils = saved.pupils?.filter(({ username }) => username !== id); saved.edits = { ...saved.edits, [id]: { deleted: true } }; for (const part of [saved.learned, saved.settings, saved.passwords, saved.given, saved.seen, saved.robots, saved.asked]) if (part) delete part[id]; });
      note('delete', { who: id });
    },
    async schoolAudit(before) {
      mustManage();
      const names = new Map(members().map(({ username, name }) => [username, name])), all = (read().audit ?? []).map(({ at, action, who, count, room, poll }, i): AuditEntry => ({ id: String(i + 1), at, action, actor: FAKE_ADMIN.name, student: (who && names.get(who)) || null, count: count ?? null, className: room ?? null, poll: (poll && allPolls().find((one) => one.id === poll)?.title) || null })).reverse();
      return reply(all.filter(({ id }) => before === undefined || Number(id) < Number(before)).slice(0, 50));
    },
    async nextPoll() { const { username } = student(), room = roomOf(username); return reply(room ? nextPoll(allPolls(), room, username) : null); },
    async answerPoll(id, answers) { const { username } = student(), room = roomOf(username); if (!room) throw new ApiFailure('FORBIDDEN', 'Phiếu này không còn mở.'); keepPolls((polls) => answerPoll(polls, id, room, username, answers)); return reply(undefined); },
    pollPicture: (id) => allPolls().find((one) => one.id === id)?.image ?? '',
    async polls() { mustManage(); return reply(allPolls().map(pollOf)); },
    async savePoll(id, draft) { mustManage(); const at = id ?? crypto.randomUUID(); keepPolls((polls) => (id === null ? addPoll(polls, at, draft) : editPoll(polls, at, draft))); note(id === null ? 'poll_add' : 'poll_edit', { poll: at }); return reply(pollOf(pollAt(allPolls(), at))); },
    async uploadPollPicture(id, file) {
      mustManage();
      const bytes = new Uint8Array(await file.arrayBuffer());
      try { keepPolls((polls) => drawPoll(polls, id, `data:${file.type};base64,${btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))}`)); } catch (error) { if (error instanceof ApiFailure) throw error; throw new ApiFailure('INVALID', 'Bản dùng thử cất hình trong trình duyệt nên chỉ giữ được hình nhỏ. Chọn hình dưới 1 MB.'); }
      return reply(pollOf(pollAt(allPolls(), id)));
    },
    async copyPoll(id) { mustManage(); const copy = crypto.randomUUID(); keepPolls((polls) => copyPoll(polls, id, copy)); note('poll_add', { poll: copy }); return reply(pollOf(pollAt(allPolls(), copy))); },
    async deletePoll(id) { mustManage(); keepPolls((polls) => { pollAt(polls, id); return polls.filter((one) => one.id !== id); }); note('poll_delete', { poll: id }); return reply(undefined); },
    async switchPoll(id, classId, change) {
      mustManage();
      const { name } = roomAt(classId), now = pollAt(allPolls(), id).classes.find((one) => one.id === classId)?.open ?? false;
      if (now !== change.open) { keepPolls((polls) => switchPoll(polls, id, classId, change.open)); note(change.open ? 'poll_open' : 'poll_close', { poll: id, room: name }); }
      return reply(pollOf(pollAt(allPolls(), id)));
    },
    async pollResult(id, classId) { mustManage(); const poll = pollAt(allPolls(), id), names = rooms(); return reply(pollResult(poll, classId === null ? names : [roomAt(classId)])); },
    async deletePollOther(id, other) { mustManage(); keepPolls((polls) => deleteOther(polls, id, other)); return reply(undefined); },
    async classLearning(classId) { mustManage(); const { course, learners } = await learnersIn(roomAt(classId)); return reply(classReport(course, learners)); },
    async studentLearning(id) {
      mustManage();
      // Bạn bịa không có tài khoản, nên phải dò theo lớp.
      const member = members().find((one) => one.username === id), room = member ? roomAt(roomId(member)) : rooms().find((one) => id.includes(`~${one.id}~`));
      const { course, learners } = room ? await learnersIn(room, id) : { course: null, learners: [] }, learner = learners.find((one) => one.id === id);
      if (!course || !room || !learner) throw new ApiFailure('NOT_FOUND', 'Không tìm thấy học sinh này.');
      return reply(studentReport(course, learner, room));
    },
    async effect(group) {
      mustManage();
      const { course, rooms: found, learners } = await groupAt(group), asks: { ask: string; lesson: string; chapter: number }[] = [];
      for (const [i, chapter] of course.chapters.slice(0, 3).entries()) { const lesson = chapter.lessons.filter(isWritten).at(1), step = lesson && (await content.lesson(lesson.id)).steps.find(({ guess }) => !guess); if (step) asks.push({ ask: step.title, lesson: lesson.title, chapter: i + 1 }); }
      return reply(effectReport(course, found, learners, asks, mondayOf(dayOf(new Date()))));
    },
    async opinions(group) {
      mustManage();
      const { course, rooms: found, learners } = await groupAt(group), counts = { ...read().opinions };
      for (const key of madeUpOpinions(course, learners)) counts[key] = (counts[key] ?? 0) + 1;
      return reply(opinionReport(course, found, counts));
    },
    async switchSurvey(classId, change) {
      mustManage();
      const { name, surveyOpen } = roomAt(classId);
      if (surveyOpen !== change.open) {
        write((saved) => { saved.surveys = [...(saved.surveys ?? []).filter((id) => id !== classId), ...(change.open ? [classId] : [])]; });
        note(change.open ? 'survey_open' : 'survey_close', { room: name });
      }
      return reply(undefined);
    },
    async reissueSlips(classId) {
      mustManage();
      roomAt(classId);
      await reply(null);
      const slips: AccountSlip[] = [];
      for (const one of members().filter((member) => roomId(member) === classId).filter((member) => { const { onFirstPassword, locked } = studentOf(member); return onFirstPassword && !locked; })) slips.push(await newSlip(one));
      if (!slips.length) throw new ApiFailure('INVALID', 'Lớp này không còn em nào chưa đăng nhập.');
      note('reissue', { count: slips.length });
      return slips;
    },
  };
}
