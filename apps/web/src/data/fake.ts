/** API giả của giai đoạn 1: ba học sinh mẫu, tiến độ lưu trong trình duyệt để tải lại trang không mất. */
import type { Course, LessonRef, Level, Me, Progress, Settings, Step, StepAttempt, Submission, SubmissionPayload, TheoryLesson } from 'contracts';
import { attemptXps, starXp, stepsToRedo, stepXps } from 'scoring';
import { ApiFailure, type Api } from './api.ts';
import { isLab, lessonsOf, shortName } from './course.ts';
import { fakeClassmates, mondayOf, rankRows } from './rank.ts';
import { dayOf, shiftDay, streakOf } from './streak.ts';

export const DEMO_USERS: { name: string; username: string; className: string; grade: number; level: Level; next: string; step: number }[] = [
  { name: 'Trần Minh An', username: 'minhan.5a', className: '5A', grade: 5, level: 'lop5', next: 'lop5.c2.b2', step: 1 },
  { name: 'Nguyễn Hà My', username: 'hamy.8a', className: '8A', grade: 8, level: 'thcs', next: 'thcs.c2.b2', step: 2 },
  { name: 'Lê Quang Huy', username: 'quanghuy.11b', className: '11B', grade: 11, level: 'thpt', next: 'thpt.c4.b3', step: 0 },
];
export const DEMO_SCHOOL = 'THU';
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
}
interface Saved { user: string | null; settings: Record<string, Settings>; learned: Record<string, Learned>; /** Học sinh đang phải đặt mật khẩu mới. */ mustChange?: string | null; /** Mã băm mật khẩu từng học sinh đã tự đặt. Chưa có thì vẫn là mật khẩu nhà trường phát. */ passwords?: Record<string, string> }
/** Mật khẩu "nhà trường phát" của ba học sinh mẫu. Đổi rồi thì hết dùng được, như máy chủ thật. */
export const HANDED_OUT = 'lan-dau';
/** Ba nút lớp mẫu gửi mật khẩu này: vào thẳng, không phụ thuộc học sinh mẫu đang có mật khẩu gì. */
export const DEMO_ENTRY = '(nút lớp mẫu)';
/** Người thử có thể gõ mật khẩu mình hay dùng, nên không cất nguyên chữ. */
const hashOf = async (username: string, password: string): Promise<string> => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${username}/${password}`)))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
interface Content { version: string; course(level: Level): Promise<Course>; lesson(id: string): Promise<TheoryLesson> }

const isWritten = ({ kind, status }: LessonRef): boolean => kind === 'theory' && status === 'ready';
const sum = (amounts: Record<string, number>): number => Object.values(amounts).reduce((total, amount) => total + amount, 0);

/** Máy chủ thật sẽ tính như vậy: bài chưa xong đầu tiên là bài đang học, các bài sau khóa. */
export function progressOf(course: Course, { done, steps, days, xp, attempts }: Learned, stepsOf: (id: string) => Step[], contentVersion: string, today: string): Progress {
  const lessons = lessonsOf(course), next = lessons.find((lesson) => !(lesson.id in done)), at = next ? steps[next.id] ?? 0 : 0;
  const nextSteps = next ? stepsOf(next.id) : [], best = next ? stepXps(nextSteps, attempts[next.id] ?? []) : {};
  return {
    level: course.level, contentVersion,
    next: next ? { lessonId: next.id, stepIndex: at, steps: nextSteps.length || 1, skipped: nextSteps.slice(0, at).filter((step) => !best[step.id]).map((step) => step.id) } : null,
    streak: streakOf(days, today),
    xp: sum(xp),
    lessons: Object.fromEntries(lessons.map((lesson) => [lesson.id, { status: lesson.id in done ? 'done' : lesson === next ? 'current' : 'locked', stars: done[lesson.id] ?? null }])),
    chapters: Object.fromEntries(course.chapters.map((chapter) => {
      const labs = chapter.lessons.filter(isLab);
      return [chapter.id, { correct: null, questions: 8, stars: labs.reduce((sum, lab) => sum + (done[lab.id] ?? 0), 0), maxStars: labs.length * 3, score: null, label: 'Chưa có điểm' }];
    })),
  };
}

/** viewer: tên đăng nhập của học sinh đang hiện trên trang, undefined khi chưa biết. Các tab dùng chung một lần đăng nhập, nên người đang đăng nhập có thể đã là bạn khác. */
export function createFakeApi(content: Content, viewer: () => string | undefined = () => undefined): Api {
  const read = (): Saved => {
    try { return JSON.parse(localStorage.getItem(KEY) ?? '') as Saved; } catch { return { user: null, settings: {}, learned: {} }; }
  };
  const write = (change: (saved: Saved) => void): void => { const saved = read(); change(saved); localStorage.setItem(KEY, JSON.stringify(saved)); };
  const reply = <T>(value: T): Promise<T> => new Promise((resolve) => setTimeout(() => resolve(value), DELAY_MS));
  const student = () => {
    const user = DEMO_USERS.find((u) => u.username === read().user), expected = viewer();
    // Không từ chối thì bài làm của bạn này ghi vào tài khoản của bạn kia.
    if (!user || (expected !== undefined && expected !== user.username)) throw new ApiFailure('UNAUTHENTICATED', 'Em cần đăng nhập lại.');
    return user;
  };
  const settingsOf = (username: string): Settings => ({ theme: 'dark', textSize: 'normal', motion: 'full', sound: 'on', ...read().settings[username] });
  const meOf = (user: (typeof DEMO_USERS)[number]): Me => ({
    id: user.username, displayName: user.name, username: user.username, role: 'student', school: { code: DEMO_SCHOOL, name: 'Trường dùng thử' },
    class: { id: user.className, name: user.className, grade: user.grade, level: user.level }, settings: settingsOf(user.username), mustChangePassword: read().mustChange === user.username,
  });
  const learnedOf = async (user: (typeof DEMO_USERS)[number]): Promise<{ course: Course; learned: Learned }> => {
    const course = await content.course(user.level), saved = read().learned[user.username];
    // Tiến độ lưu từ bản web cũ chưa có đủ các phần.
    if (saved) return { course, learned: { ...saved, days: saved.days ?? [], attempts: saved.attempts ?? {}, xp: saved.xp ?? {} } };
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
    const { course, learned } = await learnedOf(student());
    const next = lessonsOf(course).find((lesson) => !(lesson.id in learned.done));
    const steps = next && isWritten(next) ? (await content.lesson(next.id)).steps : [];
    return progressOf(course, learned, () => steps, content.version, dayOf(new Date()));
  };
  const isPassword = async (username: string, password: string): Promise<boolean> => { const own = read().passwords?.[username]; return own ? own === await hashOf(username, password) : password === HANDED_OUT; };
  /** Những bài nộp từ lúc mở trang. */
  const submissions = new Map<string, Submission>();

  return {
    async login({ schoolCode, username, password }) {
      const user = DEMO_USERS.find((u) => u.username === username.trim().toLowerCase());
      await reply(null);
      const byButton = password === DEMO_ENTRY;
      if (!user || schoolCode.trim().toUpperCase() !== DEMO_SCHOOL || !(byButton || await isPassword(user.username, password))) throw new ApiFailure('INVALID', 'Mã trường, tên đăng nhập hoặc mật khẩu chưa đúng.');
      write((saved) => { saved.user = user.username; saved.mustChange = !byButton && !saved.passwords?.[user.username] ? user.username : null; });
      return meOf(user);
    },
    async logout() { write((saved) => { saved.user = null; }); return reply(undefined); },
    async me() { const user = DEMO_USERS.find((u) => u.username === read().user); return user ? meOf(user) : null; },
    async saveSettings(settings) {
      const user = student(), merged = { ...settingsOf(user.username), ...settings };
      write((saved) => { saved.settings[user.username] = merged; });
      return reply(merged);
    },
    async changePassword({ current, next }) {
      const { username } = student();
      await reply(null);
      if (next.length < 8) throw new ApiFailure('INVALID', 'Mật khẩu mới cần ít nhất 8 ký tự.');
      if (!(await isPassword(username, current))) throw new ApiFailure('INVALID', 'Mật khẩu hiện tại chưa đúng.');
      if (next === current) throw new ApiFailure('INVALID', 'Mật khẩu mới phải khác mật khẩu hiện tại.');
      const hash = await hashOf(username, next);
      write((saved) => { saved.mustChange = null; saved.passwords = { ...saved.passwords, [username]: hash }; });
    },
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
    async submitLab(lessonId: string, _payload: SubmissionPayload, clientStars: number) {
      let gained = 0;
      await update((learned) => {
        const best = learned.done[lessonId] ?? 0;
        studyToday(learned);
        gained = starXp(best, clientStars);
        earn(learned, gained);
        if (clientStars > 0) learned.done[lessonId] = Math.max(best, clientStars);
      });
      const submission: Submission = { id: crypto.randomUUID(), lessonId, status: 'provisional', stars: clientStars, gained, message: '', createdAt: new Date().toISOString() };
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
  };
}
