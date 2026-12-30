/** Dữ liệu cho các màn: nội dung tĩnh và API, đều qua bộ nhớ đệm của React Query. */
import type { AccountSlip, Course, Effect, Intro, Lab2dLesson, Lab3dLesson, Level, Me, NewStudent, Opinion, OpinionResult, PolicyPack, Poll, PollAnswer, PollDraft, Progress, Review, ReviewAnswer, RobotLook, RobotLooks, RobotName, RosterImport, Settings, StepAttempt, StudentChange, Submission, SubmissionPayload, SurveySwitch, TheoryLesson, VerifyTask, XpGain } from 'contracts';
import { QueryCache, QueryClient, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { VOICES, type Voice } from '../lang/index.ts';
import { type Api, ApiFailure, type Group, Unreachable } from './api.ts';
import { type Unlocking, unlockingOf, visibleCourse } from './course.ts';
import { createFakeApi, DEMO_ENTRY, FAKE_ADMIN, HANDED_OUT } from './fake.ts';
import type { PolicyReport } from './fakeVerify.ts';
import { createWatch, pauseAfter } from './grading.ts';
import { browserLock, browserShelf } from './outbox.ts';
import { forgetPutOff } from './putOff.ts';
import { createRemoteApi } from './remote.ts';
import { dayOf } from './streak.ts';

/** Bản phát hành (`vite build`) ẩn chương chưa đủ nội dung và phần dành cho người duyệt. */
export const SHOW_DRAFTS = import.meta.env.MODE !== 'production';
/** Chỉ bản demo đặt trên Cloudflare mới có mã nhận góp ý. Bản nối máy chủ thật chưa có đường nhận thư nên không hiện nút. */
export const HAS_MAILBOX = import.meta.env.MODE === 'duyet';
/** Bản phát hành và bản may-chu gọi máy chủ thật. Bản phát triển và bản duyệt dùng dữ liệu giả, để xem giao diện mà không cần bật gì. */
const USES_SERVER = import.meta.env.MODE === 'production' || import.meta.env.MODE === 'may-chu';

async function getContent<T>(path: string): Promise<T> {
  const response = await fetch(`/content/${__CONTENT_VERSION__}/${path}`);
  if (!response.ok || !response.headers.get('content-type')?.includes('json')) throw new Error(`Không tải được ${path}`);
  return response.json() as Promise<T>;
}

export const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({
    // Hết phiên mà màn chưa có gì để hiện thì hỏi lại xem ai đang đăng nhập, để về màn Đăng nhập. Đang có dữ liệu, tức là có thể đang học dở, thì để yên.
    onError: (error, { state }) => { if (error instanceof ApiFailure && error.code === 'UNAUTHENTICATED' && state.data === undefined) void queryClient.invalidateQueries({ queryKey: ['me'] }); },
  }),
  defaultOptions: {
    // Mặc định của thư viện là chờ có mạng rồi mới làm. Vậy thì lúc mất mạng, bấm nút nào cũng đứng im mà không báo gì.
    mutations: { networkMode: 'always' },
    queries: { networkMode: 'always', staleTime: Infinity, refetchOnWindowFocus: false, retry: (failures, error) => failures < 1 && (!(error instanceof ApiFailure) || error instanceof Unreachable) },
  },
});
/** Bản phát lại của gói policy: số thực 32 bit, không phải JSON. Tệp thiếu thì máy chủ tĩnh trả về trang chính, nên phải xem loại. */
export async function getReplay(policyId: string, file: string): Promise<ArrayBuffer> {
  const response = await fetch(`/content/${__CONTENT_VERSION__}/policies/${policyId}/${file}`);
  if (!response.ok || response.headers.get('content-type')?.includes('html')) throw new Error(`Không tải được ${file}`);
  return response.arrayBuffer();
}
const policyQuery = <T,>(policyId: string, file: string) => ({ queryKey: ['policy', policyId, file], queryFn: () => getContent<T>(`policies/${policyId}/${file}`) });
const reportQuery = (policyId: string, file: string) => policyQuery<PolicyReport>(policyId, file);
const packsQuery = { queryKey: ['policies'], queryFn: () => getContent<PolicyPack[]>('policies/index.json') };
const verifyQuery = (id: string) => ({ queryKey: ['lab', id], queryFn: () => getContent<VerifyTask>(`labs/${id}.json`) });
const courseQuery = (level: Level) => ({ queryKey: ['course', level], queryFn: async () => visibleCourse(await getContent<Course>(`course.${level}.json`), SHOW_DRAFTS) });
const lessonQuery = (id: string) => ({ queryKey: ['lesson', id], queryFn: () => getContent<TheoryLesson>(`lessons/${id}.json`) });

/** Học sinh đang hiện trên trang này. */
const shownUser = (): string | undefined => queryClient.getQueryData<Me | null>(['me'])?.id;
/** Bài kiểm định và số liệu của gói policy trong bài, để bản dùng thử tự chấm. */
const verifyFileOf = async (id: string) => {
  const task = await queryClient.fetchQuery(verifyQuery(id)), pack = (await queryClient.fetchQuery(packsQuery)).find((one) => one.id === task.policyId)!;
  return { task, report: await queryClient.fetchQuery(reportQuery(pack.id, pack.verify)) };
};
const lessonOf = (id: string): Promise<TheoryLesson> => queryClient.fetchQuery(lessonQuery(id));

const WAITING = ['cho-mang'];
const remote = USES_SERVER ? createRemoteApi({
  viewer: shownUser, lesson: lessonOf, known: () => queryClient.getQueryData<Progress>(['progress']), shelf: browserShelf(), lock: browserLock(),
  onWaiting: (user, waiting) => { if (user === shownUser()) queryClient.setQueryData(WAITING, waiting); },
  // Hàng chờ vừa gửi xong: XP, bài đã mở và hạng trên máy chủ đã khác.
  onCaughtUp: (user) => { if (user === shownUser()) for (const key of ['progress', 'rank']) void queryClient.invalidateQueries({ queryKey: [key] }); },
}) : null;
// Hỏi lại USES_SERVER thay vì viết remote ?? ..., để trình đóng gói biết mà bỏ hẳn dữ liệu giả khỏi bản phát hành.
const api: Api = USES_SERVER ? remote! : createFakeApi({ version: __CONTENT_VERSION__, course: (level) => queryClient.fetchQuery(courseQuery(level)), lesson: lessonOf, verify: verifyFileOf }, shownUser);
/** Có câu trả lời đang nằm trong máy vì chưa có mạng. */
export const useWaiting = (): boolean => useQuery({ queryKey: WAITING, queryFn: () => false, initialData: false }).data;

/** waiting: đang chấm lại. settled: đã có kết quả cuối. lost: không hỏi được nữa, ví dụ đã đăng xuất. */
export interface Grading { state: 'waiting' | 'settled' | 'lost'; submission: Submission }
const gradingKey = (id: string) => ['submission', id];
const setGrading = (id: string, change: (now: Grading) => Grading): void => { queryClient.setQueryData<Grading>(gradingKey(id), (now) => now && change(now)); };
const watch = createWatch({
  ask: (id) => api.submission(id),
  async onSettled(submission) {
    // Sao, bài đã xong và XP đổi cùng lúc với kết quả. Tải xong mới báo, để màn không hiện sao mới cạnh tiến độ cũ.
    await Promise.all(['progress', 'rank'].map((key) => queryClient.invalidateQueries({ queryKey: [key] }))).catch(() => undefined);
    setGrading(submission.id, () => ({ state: 'settled', submission }));
  },
  onLost: (id) => setGrading(id, (now) => ({ ...now, state: 'lost' })),
});
const firstGrading = (submission: Submission): Grading => ({ state: submission.status === 'provisional' ? 'waiting' : 'settled', submission });
/** Bài vừa nộp đã chấm tới đâu. Tải lại trang thì hỏi tiếp. null khi chưa có bài nộp nào. */
export const useGrading = (submission: Submission | undefined): Grading | null => useQuery({
  queryKey: gradingKey(submission?.id ?? ''), enabled: submission !== undefined,
  queryFn: (): Grading => { watch.start(submission!); return firstGrading(submission!); },
}).data ?? null;

/** Các phiếu chờ in. Có mật khẩu nên chỉ nằm trong trang: đóng, tải lại hay đăng xuất là mất.
 *  Mỗi việc một xấp riêng, để đặt lại mật khẩu cho một em không làm mất 500 phiếu vừa tạo. */
export type SlipPile = 'roster' | `class/${string}` | `student/${string}`;
type Piles = Partial<Record<SlipPile, readonly AccountSlip[]>>;
const SLIPS = ['phieu'];
const usePiles = (): Piles => useQuery<Piles>({ queryKey: SLIPS, queryFn: () => ({}), initialData: {}, gcTime: Infinity }).data ?? {};
export const useSlips = (pile: SlipPile): readonly AccountSlip[] | null => usePiles()[pile] ?? null;
export const useAnySlips = (): boolean => Object.keys(usePiles()).length > 0;
export const forgetSlips = (pile: SlipPile): void => { queryClient.setQueryData<Piles>(SLIPS, ({ [pile]: _, ...rest } = {}) => rest); };
/** Em nào vừa có phiếu mới thì phiếu cũ của em đó ở mọi xấp đều hết dùng được, nên bỏ đi. */
const keepSlips = (pile: SlipPile, slips: readonly AccountSlip[]): void => {
  const fresh = new Set(slips.map(({ studentId }) => studentId));
  queryClient.setQueryData<Piles>(SLIPS, (piles = {}) => ({ ...Object.fromEntries((Object.entries(piles) as [string, readonly AccountSlip[]][]).map(([key, old]) => [key, old.filter(({ studentId }) => !fresh.has(studentId))] as const).filter(([, old]) => old.length)), [pile]: slips }));
};

/** Mật khẩu nhà trường phát, chỉ nhớ trong trang từ lúc đăng nhập tới lúc đổi xong. Không bao giờ cất vào bộ nhớ trình duyệt. */
let handedOut: string | null = null;
/** Đổi học sinh thì bỏ hết dữ liệu riêng của học sinh trước. Máy trường dùng chung. */
const forget = (client: QueryClient): void => {
  handedOut = null;
  watch.stopAll();
  for (const key of ['progress', 'rank', 'submission', 'review', 'robots', 'poll', 'truong']) client.removeQueries({ queryKey: [key] });
  client.setQueryData(WAITING, false);
  client.setQueryData(SLIPS, {});
  // Bấm Để sau là tới lần đăng nhập sau.
  forgetPutOff();
};
/** Lần trước đóng tab lúc chưa có mạng thì trong máy có thể còn câu trả lời của học sinh này. */
const catchUp = (me: Me | null): void => { if (me) setTimeout(() => remote?.wake(me.id)); };
if (remote) {
  const wake = (): void => { const user = shownUser(); if (user !== undefined) remote.wake(user); };
  addEventListener('online', wake);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); });
}

const meQuery = {
  queryKey: ['me'],
  queryFn: async (): Promise<Me | null> => {
    const before = shownUser(), me = await api.me();
    // Tải lại mà thấy bạn khác đã đăng nhập ở tab khác.
    if (before !== undefined && before !== me?.id) forget(queryClient);
    catchUp(me);
    return me;
  },
};
const isFromToday = (updatedAt: number): boolean => dayOf(new Date(updatedAt)) === dayOf(new Date());
/** Phiếu em vừa trả lời hay bỏ qua trong trang này. Phiếu còn trên đường gửi, hoặc đang chờ mạng, thì máy chủ vẫn tưởng là chưa hỏi. */
const surveyed = new Set<string>();
/** Chuỗi ngày học tính theo hôm nay, nên tiến độ tải từ hôm trước là đã cũ: tải lại khi mở màn khác hoặc quay lại trang. */
const progressQuery = {
  queryKey: ['progress'], refetchOnWindowFocus: true,
  queryFn: async () => { const progress = await api.progress(); return surveyed.has(`${shownUser()} ${progress.survey}`) ? { ...progress, survey: null } : progress; },
  staleTime: ({ state }: { state: { dataUpdatedAt: number } }) => (isFromToday(state.dataUpdatedAt) ? Infinity : 0),
};

export const useMe = () => useQuery(meQuery);
const STAFF: Voice = { you: 'thầy cô', You: 'Thầy cô', Me: 'Tôi' };
/** Cách xưng hô theo cấp học của học sinh đang đăng nhập. Quản trị trường thì gọi là thầy cô. */
export const useVoice = (): Voice => { const { data: me } = useMe(); return me && me.role !== 'student' ? STAFF : VOICES[me?.class?.level ?? 'thcs']; };
export const useProgress = () => useQuery(progressQuery).data;
/** Bạn cùng lớp học thêm lúc nào không biết, nên mở màn hay quay lại trang là tải lại. */
export const useRank = () => useQuery({ queryKey: ['rank'], queryFn: () => api.rank(), staleTime: 0, refetchOnWindowFocus: true });
export const useLesson = (id: string) => useQuery(lessonQuery(id));
const useLab = <T,>(id: string) => useQuery({ queryKey: ['lab', id], queryFn: () => getContent<T>(`labs/${id}.json`) });
export const useLab2d = (id: string) => useLab<Lab2dLesson>(id);
export const useLab3d = (id: string) => useLab<Lab3dLesson>(id);
export const useVerify = (id: string) => useQuery(verifyQuery(id));
/** Mọi gói policy của dự án, theo thứ tự tên. */
export const usePolicies = () => useQuery(packsQuery);
export const usePolicyReport = (pack: PolicyPack | undefined) => useQuery({ ...reportQuery(pack?.id ?? '', pack?.verify ?? ''), enabled: pack !== undefined });
/** Hình để vẽ robot của gói, đúng như trong tệp. Nặng hơn 1 MB nên màn chỉ gọi khi sắp vẽ. */
export const getPolicyShapes = (policyId: string): Promise<unknown> => queryClient.fetchQuery(policyQuery<unknown>(policyId, 'shapes.json'));
/** Tải sẵn bài kế tiếp để bấm Học tiếp là vào ngay. */
export const prefetchLesson = (id: string): Promise<void> => queryClient.prefetchQuery(lessonQuery(id));

/** Lộ trình và tiến độ của học sinh đang đăng nhập. */
export function useCourse(level: Level) {
  const course = useQuery(courseQuery(level)), progress = useQuery(progressQuery);
  return {
    data: course.data && progress.data ? { course: course.data, progress: progress.data } : null,
    // Tải lại hỏng thì vẫn dùng bản đang có, không đẩy học sinh ra khỏi bài đang học.
    failed: (course.isError && !course.data) || (progress.isError && !progress.data),
    retry: () => { void course.refetch(); void progress.refetch(); },
  };
}

/** Playground đã mở chưa. null khi chưa tải xong lộ trình. */
export function usePlaygroundLock(level: Level): Unlocking | null { const { data } = useCourse(level); return data && unlockingOf(data.course, data.progress); }

type LoginInput = Parameters<Api['login']>[0];
/** Mật khẩu ban đầu của học sinh mẫu, ghi ở màn Đăng nhập. Máy chủ thật có mật khẩu mẫu riêng, chép từ apps/api/src/demo.ts. Bản phát hành không có đoạn này. */
export const DEMO_PASSWORD = USES_SERVER ? 'robot-thu-nghiem' : HANDED_OUT;
/** Nút vào thẳng khu quản trị. Chỉ có với dữ liệu giả: máy chủ thật sinh mật khẩu quản trị ngẫu nhiên, xem README.md. */
export const DEMO_ADMIN = USES_SERVER ? null : FAKE_ADMIN;
/** Máy chủ thật không có lối vào riêng cho ba nút lớp mẫu, nên nút đó gửi mật khẩu ban đầu. */
const passwordOf = ({ password }: LoginInput): string => (USES_SERVER && SHOW_DRAFTS && password === DEMO_ENTRY ? DEMO_PASSWORD : password);
export function useLogin() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput) => api.login({ ...input, password: passwordOf(input) }),
    onSuccess: (me, input) => {
      forget(client);
      if (me.mustChangePassword) handedOut = passwordOf(input);
      client.setQueryData<Me | null>(['me'], me);
      catchUp(me);
    },
  });
}
/** Lần đăng nhập đầu. Vừa gõ mật khẩu được phát ở màn trước thì không hỏi lại, tải lại trang rồi mới phải hỏi. */
export function useFirstPassword() {
  const client = useQueryClient();
  return {
    needsCurrent: handedOut === null,
    change: useMutation({
      mutationFn: ({ current, next }: { current: string; next: string }) => api.changePassword({ current: handedOut ?? current, next }),
      onSuccess: () => { handedOut = null; client.setQueryData<Me | null>(['me'], (me) => me && { ...me, mustChangePassword: false }); },
      // Hết phiên thì về màn Đăng nhập.
      onError: (error) => { if (error instanceof ApiFailure && error.code === 'UNAUTHENTICATED') void client.invalidateQueries({ queryKey: ['me'] }); },
    }),
  };
}
/** Đóng phần làm quen ngay trên màn rồi mới gửi. Gửi hỏng thì thôi, cùng lắm lần đăng nhập sau thấy lại. */
export function useMarkSeen(): (intro: Intro) => void {
  const client = useQueryClient();
  return (intro) => {
    client.setQueryData<Me | null>(['me'], (me) => (me && !me.seen.includes(intro) ? { ...me, seen: [...me.seen, intro] } : me));
    api.markSeen(intro).catch(() => undefined);
  };
}
export function useLogout() {
  const client = useQueryClient();
  return useMutation({ mutationFn: api.logout, onSuccess: () => { forget(client); client.setQueryData<Me | null>(['me'], null); } });
}
export const useChangePassword = () => useMutation({ mutationFn: api.changePassword });

export const useRobots = () => useQuery({ queryKey: ['robots'], queryFn: () => api.robots() });
export function useSaveRobots() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (looks: Partial<Record<RobotName, RobotLook>>) => { for (const [name, look] of Object.entries(looks) as [RobotName, RobotLook][]) await api.saveRobot(name, look); },
    onSuccess: (_, looks) => client.setQueryData<RobotLooks>(['robots'], (now) => now && { ...now, ...looks }),
  });
}

/** Đổi ngay trên màn rồi mới gửi, để bấm là thấy. */
export function useSaveSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: api.saveSettings,
    onMutate: (change: Partial<Settings>) => client.setQueryData<Me | null>(['me'], (me) => me && { ...me, settings: { ...me.settings, ...change } }),
    // Mất mạng thì giữ lựa chọn trên màn. Hỏi lại máy chủ lúc này cũng hỏng, và hỏng ở đây là cả web thành màn báo lỗi, mất bài đang học.
    onError: (error) => { if (!(error instanceof Unreachable)) void client.invalidateQueries({ queryKey: ['me'] }); },
  });
}

/** Sửa một phần tiến độ đang có. Giữ nguyên thời điểm tải để chuỗi ngày học của hôm trước không bị coi là mới. */
const patchProgress = (change: (progress: Progress) => Progress): void => {
  queryClient.setQueryData<Progress>(progressQuery.queryKey, (progress) => progress && change(progress), { updatedAt: queryClient.getQueryState(progressQuery.queryKey)?.dataUpdatedAt });
};

/** Gửi một lượt trả lời hoặc bỏ qua. Trả về XP do máy chủ tính. */
export async function sendAttempt(lessonId: string, attempt: StepAttempt): Promise<XpGain> {
  const gain = await api.sendAttempts(lessonId, [attempt]);
  // XP không bao giờ giảm, nên câu trả lời về muộn không được kéo số xuống.
  patchProgress((progress) => {
    const { next } = progress, skipped = next?.skipped.filter((id) => id !== attempt.stepId) ?? [];
    return { ...progress, xp: Math.max(progress.xp, gain.xp), next: next?.lessonId === lessonId ? { ...next, skipped: attempt.answer === null ? [...skipped, attempt.stepId] : skipped } : next };
  });
  // Câu đúng đầu tiên trong ngày làm chuỗi ngày học dài thêm. Tải lại phía sau, không giữ số XP phải chờ.
  const known = queryClient.getQueryState<Progress>(progressQuery.queryKey);
  if (attempt.correct && !(known?.data?.streak.today && isFromToday(known.dataUpdatedAt))) void queryClient.invalidateQueries(progressQuery);
  return gain;
}
export function saveStep(lessonId: string, stepIndex: number): void {
  patchProgress((progress) => (progress.next?.lessonId === lessonId ? { ...progress, next: { ...progress.next, stepIndex } } : progress));
  // Hỏng thì thôi: câu sau lại ghi bước mới, và lúc hoàn thành bài mới cần báo.
  api.saveStep(lessonId, stepIndex).catch(() => undefined);
}
export const useCompleteLesson = () => {
  const client = useQueryClient();
  return useMutation({ mutationFn: api.completeLesson, onSuccess: ({ progress }) => client.setQueryData(['progress'], progress) });
};

/** Nộp bài thực hành. Chờ tiến độ mới rồi mới xong, để màn sau thấy ngay bài kế tiếp đã mở. */
export function useSubmitLab(lessonId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ payload, stars }: { payload: SubmissionPayload; stars: number }) => api.submitLab(lessonId, payload, stars),
    onSuccess: (submission) => {
      client.setQueryData<Grading>(gradingKey(submission.id), firstGrading(submission));
      watch.start(submission);
      return client.invalidateQueries(progressQuery);
    },
  });
}

/** Lần ôn chương đang làm. Rời màn là quên, vì vào lại có thể là một lần ôn khác. Trong lúc làm thì không tải lại. */
export const useReview = (chapterId: string) => useQuery({ queryKey: ['review', chapterId], queryFn: () => api.startReview(chapterId), gcTime: 0 });
/** Gửi câu trả lời, nhận đúng hay sai và lời giải thích. */
export async function answerReview({ id, questions }: Review, lessonId: string, questionId: string, answer: number): Promise<ReviewAnswer> {
  const result = await api.answerReview(id, questionId, answer), done = questions.findIndex((question) => question.id === questionId) + 1;
  // Để Trang chủ và Lộ trình ghi đúng câu đang dở.
  patchProgress((progress) => (progress.next?.lessonId === lessonId ? { ...progress, next: { ...progress.next, stepIndex: Math.min(done, questions.length - 1), steps: questions.length } } : progress));
  return result;
}
/** Nộp lần ôn. Xong thì tiến độ đã có điểm chương mới. */
export const useFinishReview = () => {
  const client = useQueryClient();
  return useMutation({ mutationFn: api.finishReview, onSuccess: ({ progress }) => client.setQueryData(['progress'], progress) });
};
/** Điểm chương còn là điểm tạm thì hỏi lại tới khi chấm xong, cùng nhịp với bài nộp. Tải lại trang thì watch không còn, nên màn điểm phải tự hỏi. since: lúc mở màn. */
export function useSettledScore(provisional: boolean, since: number): void {
  useQuery({ ...progressQuery, refetchInterval: provisional && (() => pauseAfter(Date.now() - since)) });
}

/** Gửi phiếu ý kiến, hoặc báo là bỏ qua. Không chờ và không báo lỗi: đây là việc phụ, không được giữ chân em. */
export function sendOpinion(chapterId: string, opinion: Opinion | null): void {
  surveyed.add(`${shownUser()} ${chapterId}`);
  patchProgress((progress) => ({ ...progress, survey: null }));
  api.sendOpinion(chapterId, opinion).catch(() => undefined);
}
/** Hỏi lại tiến độ khi vào Trang chủ. Thầy cô có thể vừa mở phiếu ý kiến trong lúc web đang mở sẵn. */
export const refreshProgress = (): void => { void queryClient.invalidateQueries(progressQuery); };
/** Phiếu của trường đang chờ em trả lời. Hỏi lại mỗi lần vào màn. */
export const useNextPoll = () => useQuery({ queryKey: ['poll'], staleTime: 0, queryFn: async () => { const poll = await api.nextPoll(); return poll && surveyed.has(`${shownUser()} ${poll.id}`) ? null : poll; } }).data ?? null;
export function sendPoll(id: string, answers: PollAnswer[] | null): void {
  surveyed.add(`${shownUser()} ${id}`);
  api.answerPoll(id, answers).catch(() => undefined);
}
export const pollPicture = (id: string): string => api.pollPicture(id);

// ───────────── Quản trị trường ─────────────
const SCHOOL = 'truong';
/** Hết phiên thì về màn Đăng nhập. */
const signedOut = (error: Error): void => { if (error instanceof ApiFailure && error.code === 'UNAUTHENTICATED') void queryClient.invalidateQueries({ queryKey: ['me'] }); };
/** Mở màn là tải lại: quản trị khác, hoặc chính học sinh, có thể vừa đổi gì đó. */
const live = { staleTime: 0, refetchOnWindowFocus: true };
export const useSchoolClasses = () => useQuery({ queryKey: [SCHOOL, 'lop'], queryFn: () => api.schoolClasses(), ...live });
export const useSchoolOverview = (year: string | undefined) => useQuery({ queryKey: [SCHOOL, 'tong-quan', year], queryFn: () => api.schoolOverview(year!), enabled: year !== undefined, ...live });
export const useStudentsIn = (classId: string) => useQuery({ queryKey: [SCHOOL, 'lop', classId], queryFn: () => api.studentsIn(classId), ...live });
/** Đang gõ tiếp thì giữ kết quả cũ trên màn, khỏi chớp. */
export const useFindStudents = (text: string) => useQuery({ queryKey: [SCHOOL, 'tim', text], queryFn: () => api.findStudents(text), enabled: text !== '', placeholderData: (before) => before, ...live });
export const useSchoolStudent = (id: string) => useQuery({ queryKey: [SCHOOL, 'em', id], queryFn: () => api.schoolStudent(id), ...live });

/** Việc ghi nào xong cũng làm số liệu ở các màn khác cũ đi. Câu trả lời có thể có mật khẩu nên không để nằm lại trong bộ nhớ đệm. */
const useSchoolWork = <Input, Output>(work: (input: Input) => Promise<Output>, done: (output: Output, input: Input) => void) => useMutation({
  gcTime: 0, mutationFn: work, onError: signedOut,
  onSuccess: (output, input) => { done(output, input); void queryClient.invalidateQueries({ queryKey: [SCHOOL] }); },
});
/** Kiểm tra danh sách lớp hoặc tạo tài khoản. Phiếu nhận được thì giữ lại ngay ở đây, để màn đã đóng vẫn không mất mật khẩu. */
export const useImportRoster = () => useSchoolWork((input: RosterImport) => api.importRoster(input), ({ slips }) => { if (slips.length) keepSlips('roster', slips); });
export const useAddStudent = () => useSchoolWork((student: NewStudent) => api.addStudent(student), (slip) => keepSlips(`student/${slip.studentId}`, [slip]));
export const useResetPassword = () => useSchoolWork((studentId: string) => api.resetPassword(studentId), (slip) => keepSlips(`student/${slip.studentId}`, [slip]));
export const useReissueSlips = () => useSchoolWork((classId: string) => api.reissueSlips(classId), (slips, classId) => keepSlips(`class/${classId}`, slips));
const POLLS = [SCHOOL, 'phieu'];
export const usePolls = () => useQuery({ queryKey: POLLS, queryFn: () => api.polls(), ...live });
/** Đặt ngay phiếu vừa đổi vào danh sách, để mở màn của nó là thấy, không chờ tải lại. */
const keepPoll = (poll: Poll): void => { queryClient.setQueryData<Poll[]>(POLLS, (all) => all && (all.some(({ id }) => id === poll.id) ? all.map((one) => (one.id === poll.id ? poll : one)) : [poll, ...all])); };
/** image: hình vừa chọn từ máy. Phiếu mới phải có trước rồi mới gửi hình được. */
export const useSavePoll = () => useSchoolWork(async ({ id, draft, image, onMade }: { id: string | null; draft: PollDraft; image: Blob | null; /** Đã có phiếu, dù hình có thể gửi chưa xong. */ onMade(id: string): void }) => { const saved = await api.savePoll(id, image ? { ...draft, picture: 'none' } : draft); keepPoll(saved); onMade(saved.id); return image ? api.uploadPollPicture(saved.id, image) : saved; }, keepPoll);
export const useCopyPoll = () => useSchoolWork((id: string) => api.copyPoll(id), keepPoll);
export const useDeletePoll = () => useSchoolWork((id: string) => api.deletePoll(id), (_, id) => { queryClient.setQueryData<Poll[]>(POLLS, (all) => all?.filter((one) => one.id !== id)); });
export const useSwitchPoll = () => useSchoolWork(({ id, classId, change }: { id: string; classId: string; change: SurveySwitch }) => api.switchPoll(id, classId, change), keepPoll);
export const usePollResult = (id: string, classId: string | null) => useQuery({ queryKey: [...POLLS, id, classId], queryFn: () => api.pollResult(id, classId), placeholderData: (before) => before, ...live });
export const useDeletePollOther = (id: string) => useSchoolWork((otherId: string) => api.deletePollOther(id, otherId), () => undefined);

/** Bản dùng thử có thêm học sinh và phiếu bịa. Màn nào có số bịa thì phải nói rõ. */
export const MADE_UP_REPORTS = !USES_SERVER;
export const useClassLearning = (classId: string) => useQuery({ queryKey: [SCHOOL, 'hoc-tap', 'lop', classId], queryFn: () => api.classLearning(classId), ...live });
export const useStudentLearning = (id: string) => useQuery({ queryKey: [SCHOOL, 'hoc-tap', 'em', id], queryFn: () => api.studentLearning(id), ...live });
/** Đổi lớp thì giữ số cũ trên màn tới khi có số mới, khỏi chớp. */
export const useSchoolEffect = (group: Group | null) => useQuery({ queryKey: [SCHOOL, 'hieu-qua', group], queryFn: () => api.effect(group!), enabled: group !== null, placeholderData: (before) => before, ...live });
export const useOpinions = (group: Group | null) => useQuery({ queryKey: [SCHOOL, 'y-kien', group], queryFn: () => api.opinions(group!), enabled: group !== null, placeholderData: (before) => before, ...live });
/** Cho tệp Excel: mỗi lớp một lần hỏi, lần lượt để máy chủ khỏi phải tính cả khối cùng lúc. */
export const useReport = () => useSchoolWork(async (classIds: readonly string[]) => { const all: { effect: Effect; opinions: OpinionResult[] }[] = []; for (const classId of classIds) { const [effect, opinions] = await Promise.all([api.effect({ classId }), api.opinions({ classId })]); all.push({ effect, opinions }); } return all; }, () => undefined);
/** Mở hay tắt phiếu ý kiến cho một lớp. */
export const useSwitchSurvey = () => useSchoolWork(({ classId, change }: { classId: string; change: SurveySwitch }) => api.switchSurvey(classId, change), () => undefined);
export const useChangeStudent = (id: string) => useSchoolWork((change: StudentChange) => api.changeStudent(id, change), (student) => queryClient.setQueryData([SCHOOL, 'em', id], student));
/** Xóa xong thì bỏ luôn mọi thứ đang nhớ về em đó, kể cả phiếu chưa in. */
export const useDeleteStudent = (id: string) => useSchoolWork((displayName: string) => api.deleteStudent(id, displayName), () => { forgetSlips(`student/${id}`); queryClient.removeQueries({ queryKey: [SCHOOL, 'em', id] }); });
/** Mỗi trang 50 dòng. Trang ngắn hơn là hết. */
const AUDIT_PAGE = 50;
export const useSchoolAudit = () => useInfiniteQuery({ queryKey: [SCHOOL, 'nhat-ky'], queryFn: ({ pageParam }) => api.schoolAudit(pageParam), initialPageParam: undefined as string | undefined, getNextPageParam: (last) => (last.length < AUDIT_PAGE ? undefined : last.at(-1)!.id), ...live });
