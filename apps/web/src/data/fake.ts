/** API giả của giai đoạn 1: ba học sinh mẫu, tiến độ lưu trong trình duyệt để tải lại trang không mất. */
import type { Course, Level, Me, Progress, Settings, StepAttempt, SubmissionPayload, TheoryLesson } from 'contracts';
import { starXp, stepXps } from 'scoring';
import { ApiFailure, type Api } from './api.ts';
import { isLab, lessonsOf } from './course.ts';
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
  attempts: Record<string, Pick<StepAttempt, 'stepId' | 'correct' | 'usedHint'>[]>;
  /** XP kiếm được theo ngày, vì bảng xếp hạng tính theo tuần. */
  xp: Record<string, number>;
}
interface Saved { user: string | null; settings: Record<string, Settings>; learned: Record<string, Learned> }
interface Content { version: string; course(level: Level): Promise<Course>; lesson(id: string): Promise<TheoryLesson> }

const sum = (amounts: Record<string, number>): number => Object.values(amounts).reduce((total, amount) => total + amount, 0);

/** Máy chủ thật sẽ tính như vậy: bài chưa xong đầu tiên là bài đang học, các bài sau khóa. */
export function progressOf(course: Course, { done, steps, days, xp, stepCount }: Omit<Learned, 'attempts'> & { stepCount(id: string): number }, contentVersion: string, today: string): Progress {
  const lessons = lessonsOf(course), next = lessons.find((lesson) => !(lesson.id in done));
  return {
    level: course.level, contentVersion,
    next: next ? { lessonId: next.id, stepIndex: steps[next.id] ?? 0, steps: stepCount(next.id) } : null,
    streak: streakOf(days, today),
    xp: sum(xp),
    lessons: Object.fromEntries(lessons.map((lesson) => [lesson.id, { status: lesson.id in done ? 'done' : lesson === next ? 'current' : 'locked', stars: done[lesson.id] ?? null }])),
    chapters: Object.fromEntries(course.chapters.map((chapter) => {
      const labs = chapter.lessons.filter(isLab);
      return [chapter.id, { correct: null, questions: 8, stars: labs.reduce((sum, lab) => sum + (done[lab.id] ?? 0), 0), maxStars: labs.length * 3, score: null, label: 'Chưa có điểm' }];
    })),
  };
}

export function createFakeApi(content: Content): Api {
  const read = (): Saved => {
    try { return JSON.parse(localStorage.getItem(KEY) ?? '') as Saved; } catch { return { user: null, settings: {}, learned: {} }; }
  };
  const write = (change: (saved: Saved) => void): void => { const saved = read(); change(saved); localStorage.setItem(KEY, JSON.stringify(saved)); };
  const reply = <T>(value: T): Promise<T> => new Promise((resolve) => setTimeout(() => resolve(value), DELAY_MS));
  const student = () => {
    const user = DEMO_USERS.find((u) => u.username === read().user);
    if (!user) throw new ApiFailure('UNAUTHENTICATED', 'Em cần đăng nhập lại.');
    return user;
  };
  const settingsOf = (username: string): Settings => ({ theme: 'dark', textSize: 'normal', motion: 'full', sound: 'on', ...read().settings[username] });
  const meOf = (user: (typeof DEMO_USERS)[number]): Me => ({
    id: user.username, displayName: user.name, username: user.username, role: 'student', school: { code: DEMO_SCHOOL, name: 'Trường dùng thử' },
    class: { id: user.className, name: user.className, grade: user.grade, level: user.level }, settings: settingsOf(user.username),
  });
  const learnedOf = async (user: (typeof DEMO_USERS)[number]): Promise<{ course: Course; learned: Learned }> => {
    const course = await content.course(user.level), saved = read().learned[user.username];
    // Tiến độ lưu từ bản web cũ chưa có đủ các phần.
    if (saved) return { course, learned: { ...saved, days: saved.days ?? [], attempts: saved.attempts ?? {}, xp: saved.xp ?? {} } };
    // Học sinh mẫu đã học hai ngày trước, nên trả lời đúng một câu là thấy chuỗi lên 3.
    const today = dayOf(new Date()), days = [shiftDay(today, -2), shiftDay(today, -1)];
    const lessons = lessonsOf(course), before = lessons.slice(0, Math.max(0, lessons.findIndex((l) => l.id === user.next)));
    return { course, learned: { done: Object.fromEntries(before.map((l) => [l.id, isLab(l) ? 2 : null])), steps: { [user.next]: user.step }, days, attempts: {}, xp: {} } };
  };
  const update = async (change: (learned: Learned) => void): Promise<void> => {
    const user = student(), { learned } = await learnedOf(user);
    change(learned);
    write((saved) => { saved.learned[user.username] = learned; });
  };
  const studyToday = (learned: Learned): void => { const today = dayOf(new Date()); if (!learned.days.includes(today)) learned.days.push(today); };
  const earn = (learned: Learned, amount: number): void => { const today = dayOf(new Date()); if (amount > 0) learned.xp[today] = (learned.xp[today] ?? 0) + amount; };
  const progress = async (): Promise<Progress> => {
    const { course, learned } = await learnedOf(student());
    const next = lessonsOf(course).find((lesson) => !(lesson.id in learned.done));
    const steps = next?.kind === 'theory' && next.status === 'ready' ? (await content.lesson(next.id)).steps.length : 1;
    return progressOf(course, { ...learned, stepCount: () => steps }, content.version, dayOf(new Date()));
  };

  return {
    async login({ schoolCode, username, password }) {
      const user = DEMO_USERS.find((u) => u.username === username.trim().toLowerCase());
      await reply(null);
      if (!user || !password || schoolCode.trim().toUpperCase() !== DEMO_SCHOOL) throw new ApiFailure('INVALID', 'Mã trường, tên đăng nhập hoặc mật khẩu chưa đúng.');
      write((saved) => { saved.user = user.username; });
      return meOf(user);
    },
    async logout() { write((saved) => { saved.user = null; }); return reply(undefined); },
    async me() { const user = DEMO_USERS.find((u) => u.username === read().user); return user ? meOf(user) : null; },
    async saveSettings(settings) {
      const user = student(), merged = { ...settingsOf(user.username), ...settings };
      write((saved) => { saved.settings[user.username] = merged; });
      return reply(merged);
    },
    async changePassword({ next }) { student(); await reply(null); if (next.length < 8) throw new ApiFailure('INVALID', 'Mật khẩu mới cần ít nhất 8 ký tự.'); },
    progress,
    async saveStep(lessonId, stepIndex) { await update((learned) => { if (!(lessonId in learned.done)) learned.steps[lessonId] = stepIndex; }); return reply(undefined); },
    async sendAttempts(lessonId: string, attempts: StepAttempt[]) {
      const { steps } = await content.lesson(lessonId);
      let gained = 0, xp = 0;
      await update((learned) => {
        const before = learned.attempts[lessonId] ?? [], after = [...before, ...attempts.map(({ stepId, correct, usedHint }) => ({ stepId, correct, usedHint }))];
        learned.attempts[lessonId] = after;
        gained = sum(stepXps(steps, after)) - sum(stepXps(steps, before));
        earn(learned, gained);
        xp = sum(learned.xp);
        if (attempts.some((attempt) => attempt.correct)) studyToday(learned);
      });
      return reply({ gained, xp });
    },
    async completeLesson(lessonId) { await update((learned) => { learned.done[lessonId] ??= null; }); return reply(await progress()); },
    // API giả không chấm lại, nên sao mãi là sao tạm. Bài xong khi có ít nhất một sao, giữ lần cao nhất.
    async submitLab(lessonId: string, _payload: SubmissionPayload, clientStars: number) {
      let gained = 0;
      await update((learned) => {
        const best = learned.done[lessonId] ?? 0;
        studyToday(learned);
        gained = starXp(best, clientStars);
        earn(learned, gained);
        if (clientStars > 0) learned.done[lessonId] = Math.max(best, clientStars);
      });
      return reply({ id: crypto.randomUUID(), lessonId, status: 'provisional' as const, stars: clientStars, gained, message: '', createdAt: new Date().toISOString() });
    },
  };
}
