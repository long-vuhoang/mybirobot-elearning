/** API gọi máy chủ thật, theo docs/03. Việc học đi qua hàng chờ ở outbox.ts nên mất mạng vẫn học tiếp được. */
import type { ApiError, LessonFinish, Me, Poll, PollAsk, Progress, StepAttempt, Submission, TheoryLesson, XpGain } from 'contracts';
import { attemptXps, stepXps } from 'scoring';
import { ApiFailure, type Api, type Group, Unreachable } from './api.ts';
import { createOutbox, type Item, type Lock, type Shelf } from './outbox.ts';

/** Quá chừng này thì coi như mất mạng. */
const WAIT_MS = 15_000;
/** Còn việc trong hàng mà chưa có mạng thì thử lại sau 5 giây, rồi thưa dần tới một phút. */
const RETRY_MS = 5000, RETRY_MOST_MS = 60_000;
/** Học sinh bấm Đăng xuất lúc mất mạng. Phiên nằm trong cookie trang không đụng tới được, nên nhớ lại để đăng xuất nốt khi có mạng. */
const LEFT = 'mybirobot.cho-dang-xuat';

type Attempts = StepAttempt[];
export interface RemoteOptions {
  /** Id của học sinh đang hiện trên trang, undefined khi chưa đăng nhập. */
  viewer(): string | undefined;
  lesson(id: string): Promise<TheoryLesson>;
  /** Tiến độ đang có trên trang, để ước lượng XP lúc mất mạng. */
  known(): Progress | undefined;
  shelf: Shelf; lock: Lock;
  onWaiting(user: string, waiting: boolean): void;
  onCaughtUp(user: string): void;
  fetch?: typeof fetch;
}
export interface Remote extends Api {
  /** Gửi nốt những gì học sinh này còn trong hàng chờ, và tự thử lại tới khi hết. */
  wake(user: string): void;
}

const groupQuery = (group: Group): string => new URLSearchParams('classId' in group ? { class: group.classId } : { year: group.year, grade: String(group.grade) }).toString();
const keyOf = (...parts: string[]): string => parts.join('_').replace(/[^\w-]/g, '-').slice(0, 100);

export function createRemoteApi({ viewer, lesson, known, shelf, lock, onWaiting, onCaughtUp, fetch: load = fetch }: RemoteOptions): Remote {
  async function request<T>(method: string, path: string, { body, file, user = viewer() ?? null, key }: { body?: object; /** Gửi nguyên một tệp thay cho JSON. */ file?: Blob; /** null là không kèm: chính là câu hỏi ai đang đăng nhập. */ user?: string | null; key?: string } = {}): Promise<T> {
    let response: Response, data: unknown;
    try {
      response = await load(`/api/v1${path}`, {
        method, signal: AbortSignal.timeout(WAIT_MS), cache: 'no-store',
        headers: { ...(body && { 'content-type': 'application/json' }), ...(user !== null && { 'x-user-id': user }), ...(key !== undefined && { 'idempotency-key': key }) },
        ...(body && { body: JSON.stringify(body) }), ...(file && { body: file }),
      });
      if (response.status === 204) return undefined as T;
      // Trang đăng nhập wifi của trường trả HTML với mã 200.
      if (!response.headers.get('content-type')?.includes('json')) throw new Unreachable();
      data = await response.json();
    } catch { throw new Unreachable(); }
    if (response.ok) return data as T;
    const error = (data as Partial<ApiError> | null)?.error;
    if (response.status >= 500 || !error) throw new Unreachable();
    throw new ApiFailure(error.code, error.message);
  }

  const at = (lessonId: string): string => `/me/lessons/${encodeURIComponent(lessonId)}`;
  const send = ({ user, job }: Item): Promise<unknown> => {
    if (job.kind === 'attempt') return request('POST', `${at(job.lessonId)}/attempts`, { user, body: { attempts: [job.attempt] }, key: keyOf(job.lessonId, job.attempt.stepId, job.attempt.at) });
    if (job.kind === 'step') return request('PUT', `${at(job.lessonId)}/step`, { user, body: { stepIndex: job.stepIndex } });
    if (job.kind === 'poll') return request('POST', `/me/polls/${encodeURIComponent(job.pollId)}/answers`, { user, body: { answers: job.answers } });
    if (job.kind === 'opinion') return request('POST', `/me/chapters/${encodeURIComponent(job.chapterId)}/opinion`, { user, body: { opinion: job.opinion } });
    return request('POST', `${at(job.lessonId)}/complete`, { user });
  };

  let timer: ReturnType<typeof setTimeout> | undefined, pause = RETRY_MS;
  const outbox = createOutbox({
    shelf, lock, send, onCaughtUp,
    onWaiting(user, waiting) {
      clearTimeout(timer);
      if (waiting) { timer = setTimeout(() => wake(user), pause); pause = Math.min(pause * 2, RETRY_MOST_MS); } else pause = RETRY_MS;
      onWaiting(user, waiting);
    },
  });
  const wake = (user: string): void => { if (viewer() === undefined || viewer() === user) void outbox.flush(user); };

  const mustView = (): string => { const user = viewer(); if (user === undefined) throw new ApiFailure('UNAUTHENTICATED', 'Cần đăng nhập lại.'); return user; };

  /** Các lượt trả lời từ lúc mở trang, theo từng bài. */
  const session = new Map<string, Attempts>();
  /** Mất mạng thì tự tính XP để số trên màn vẫn nhảy. Chỉ là số tạm: có mạng lại thì lấy số của máy chủ. */
  async function estimate(lessonId: string, before: Attempts, sent: Attempts): Promise<XpGain> {
    const { steps } = await lesson(lessonId), all = [...before, ...sent], total = (attempts: Attempts): number => Object.values(stepXps(steps, attempts)).reduce((sum, xp) => sum + xp, 0), progress = known();
    const gained = progress?.lessons[lessonId]?.status === 'done' ? 0 : total(all) - total(before);
    return { worth: attemptXps(steps, all).slice(before.length).reduce((sum, xp) => sum + xp, 0), gained, xp: (progress?.xp ?? 0) + gained };
  }

  /** Mất mạng thì phiếu nằm trong hàng chờ và tự gửi. Lớp vừa tắt phiếu thì thôi. Cả hai đều không phải việc của em. */
  const postQuietly = async (id: string, job: Item['job']): Promise<void> => { const user = mustView(); try { await outbox.post(user, `${user}|${id}`, job); } catch (error) { if (!(error instanceof ApiFailure) || error.code === 'UNAUTHENTICATED') throw error; } };
  /** Thay hình thì địa chỉ phải đổi, nếu không trang đang mở vẫn hiện hình cũ. */
  let pictureNo = 1;

  /** Khóa của bài nộp chưa nhận được câu trả lời: bấm Nộp bài lần nữa với đúng bài đó thì vẫn là một lần nộp. */
  const pendingSubmissions = new Map<string, string>();

  return {
    wake,
    async login(input) {
      const me = await request<Me>('POST', '/auth/login', { body: input, user: null });
      try { localStorage.removeItem(LEFT); } catch { /* Chặn bộ nhớ trang thì cũng chưa từng nhớ gì. */ }
      return me;
    },
    async logout() {
      try { await request('POST', '/auth/logout'); } catch (error) {
        if (!(error instanceof Unreachable)) throw error;
        localStorage.setItem(LEFT, '1');
      }
    },
    async me() {
      let left = false;
      try { left = localStorage.getItem(LEFT) !== null; } catch { /* Như trên. */ }
      if (left) { await request('POST', '/auth/logout'); localStorage.removeItem(LEFT); return null; }
      try { return await request<Me>('GET', '/me', { user: null }); } catch (error) { if ((error as ApiFailure).code === 'UNAUTHENTICATED') return null; throw error; }
    },
    saveSettings: (settings) => request('PATCH', '/me/settings', { body: settings }),
    changePassword: (input) => request('POST', '/me/password', { body: input }),
    markSeen: (intro) => request('POST', '/me/seen', { body: { intro } }),
    robots: () => request('GET', '/me/robots'),
    saveRobot: (name, look) => request('PUT', `/me/robots/${name}`, { user: mustView(), body: look }),
    progress: () => request('GET', '/me/progress'),
    rank: () => request('GET', '/me/rank'),
    async saveStep(lessonId, stepIndex) { const user = mustView(); await outbox.post(user, `${user}|cau|${lessonId}`, { kind: 'step', lessonId, stepIndex }); },
    async sendAttempts(lessonId, attempts) {
      const user = mustView(), before = session.get(lessonId) ?? [];
      const gains: XpGain[] = [];
      for (const [i, attempt] of attempts.entries()) {
        const earlier = [...before.filter(({ stepId, at: when }) => !attempts.some((one) => one.stepId === stepId && one.at === when)), ...attempts.slice(0, i)];
        try { gains.push(await outbox.post(user, `${user}|tra-loi|${lessonId}|${attempt.stepId}|${attempt.at}`, { kind: 'attempt', lessonId, attempt }) as XpGain); } catch (error) {
          // Đã nằm trong hàng chờ, sẽ tự gửi. Học sinh học tiếp như thường.
          if (!(error instanceof Unreachable)) throw error;
          gains.push(await estimate(lessonId, earlier, [attempt]));
        }
        session.set(lessonId, [...earlier, attempt]);
      }
      return { worth: gains.reduce((sum, { worth }) => sum + worth, 0), gained: gains.reduce((sum, { gained }) => sum + gained, 0), xp: Math.max(...gains.map(({ xp }) => xp)) };
    },
    async completeLesson(lessonId) {
      const user = mustView(), finish = await outbox.post(user, `${user}|xong|${lessonId}`, { kind: 'complete', lessonId }) as LessonFinish;
      session.delete(lessonId);
      return finish;
    },
    sendOpinion: (chapterId, opinion) => postQuietly(`y-kien|${chapterId}`, { kind: 'opinion', chapterId, opinion }),
    answerPoll: (pollId, answers) => postQuietly(`phieu|${pollId}`, { kind: 'poll', pollId, answers }),
    nextPoll: async () => (await request<{ poll: PollAsk | null }>('GET', '/me/poll')).poll,
    pollPicture: (id) => `/api/v1/polls/${encodeURIComponent(id)}/picture?v=${pictureNo}`,
    polls: () => request('GET', '/school/polls'),
    savePoll: (id, draft) => request(id === null ? 'POST' : 'PUT', id === null ? '/school/polls' : `/school/polls/${encodeURIComponent(id)}`, { user: mustView(), body: draft }),
    async uploadPollPicture(id, file) { const poll = await request<Poll>('POST', `/school/polls/${encodeURIComponent(id)}/picture`, { user: mustView(), file }); pictureNo++; return poll; },
    copyPoll: (id) => request('POST', `/school/polls/${encodeURIComponent(id)}/copy`, { user: mustView() }),
    deletePoll: (id) => request('POST', `/school/polls/${encodeURIComponent(id)}/delete`, { user: mustView() }),
    switchPoll: (id, classId, change) => request('POST', `/school/polls/${encodeURIComponent(id)}/classes/${encodeURIComponent(classId)}`, { user: mustView(), body: change }),
    pollResult: (id, classId) => request('GET', `/school/polls/${encodeURIComponent(id)}/result${classId === null ? '' : `?class=${encodeURIComponent(classId)}`}`),
    deletePollOther: (id, otherId) => request('POST', `/school/polls/${encodeURIComponent(id)}/others/${encodeURIComponent(otherId)}/delete`, { user: mustView() }),
    classLearning: (classId) => request('GET', `/school/learning/classes/${encodeURIComponent(classId)}`),
    studentLearning: (id) => request('GET', `/school/learning/students/${encodeURIComponent(id)}`),
    effect: (group) => request('GET', `/school/effect?${groupQuery(group)}`),
    opinions: (group) => request('GET', `/school/opinions?${groupQuery(group)}`),
    async submitLab(lessonId, payload, stars) {
      const user = mustView(), same = JSON.stringify([user, lessonId, payload, stars]), key = pendingSubmissions.get(same) ?? crypto.randomUUID();
      pendingSubmissions.set(same, key);
      const submission = await request<Submission>('POST', `${at(lessonId)}/submissions`, { user, body: { payload, stars }, key });
      pendingSubmissions.delete(same);
      return submission;
    },
    importRoster: (input) => request('POST', '/school/roster', { user: mustView(), body: input }),
    schoolClasses: () => request('GET', '/school/classes'),
    schoolOverview: (year) => request('GET', `/school/overview?year=${encodeURIComponent(year)}`),
    studentsIn: (classId) => request('GET', `/school/students?class=${encodeURIComponent(classId)}`),
    findStudents: (text) => request('GET', `/school/students?find=${encodeURIComponent(text)}`),
    schoolStudent: (id) => request('GET', `/school/students/${encodeURIComponent(id)}`),
    addStudent: (student) => request('POST', '/school/students', { user: mustView(), body: student }),
    changeStudent: (id, change) => request('PATCH', `/school/students/${encodeURIComponent(id)}`, { user: mustView(), body: change }),
    resetPassword: (id) => request('POST', `/school/students/${encodeURIComponent(id)}/password`, { user: mustView() }),
    deleteStudent: (id, displayName) => request('POST', `/school/students/${encodeURIComponent(id)}/delete`, { user: mustView(), body: { displayName } }),
    schoolAudit: (before) => request('GET', `/school/audit${before === undefined ? '' : `?before=${encodeURIComponent(before)}`}`),
    switchSurvey: (classId, change) => request('POST', `/school/classes/${encodeURIComponent(classId)}/survey`, { user: mustView(), body: change }),
    reissueSlips: (classId) => request('POST', `/school/classes/${encodeURIComponent(classId)}/slips`, { user: mustView() }),
    submission: (id) => request('GET', `/me/submissions/${encodeURIComponent(id)}`),
    // Ôn chương không đi qua hàng chờ: đáp án chỉ có ở máy chủ nên mất mạng thì không chấm được.
    startReview: (chapterId) => request('POST', `/me/chapters/${encodeURIComponent(chapterId)}/reviews`, { user: mustView() }),
    answerReview: (reviewId, questionId, answer) => request('POST', `/me/reviews/${encodeURIComponent(reviewId)}/answers`, { user: mustView(), body: { questionId, answer } }),
    finishReview: (reviewId) => request('POST', `/me/reviews/${encodeURIComponent(reviewId)}/finish`, { user: mustView() }),
  };
}
