/** Dữ liệu cho các màn: nội dung tĩnh và API, đều qua bộ nhớ đệm của React Query. */
import type { Course, Lab2dLesson, Lab3dLesson, Level, Me, Progress, Settings, StepAttempt, SubmissionPayload, TheoryLesson, XpGain } from 'contracts';
import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { VOICES, type Voice } from '../lang/index.ts';
import { visibleCourse } from './course.ts';
import { createFakeApi } from './fake.ts';
import { dayOf } from './streak.ts';

/** Bản phát hành (`vite build`) ẩn chương chưa đủ nội dung và phần dành cho người duyệt. */
export const SHOW_DRAFTS = import.meta.env.MODE !== 'production';

async function getContent<T>(path: string): Promise<T> {
  const response = await fetch(`/content/${__CONTENT_VERSION__}/${path}`);
  if (!response.ok || !response.headers.get('content-type')?.includes('json')) throw new Error(`Không tải được ${path}`);
  return response.json() as Promise<T>;
}

export const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: 1, refetchOnWindowFocus: false } } });
const courseQuery = (level: Level) => ({ queryKey: ['course', level], queryFn: async () => visibleCourse(await getContent<Course>(`course.${level}.json`), SHOW_DRAFTS) });
const lessonQuery = (id: string) => ({ queryKey: ['lesson', id], queryFn: () => getContent<TheoryLesson>(`lessons/${id}.json`) });

const api = createFakeApi({
  version: __CONTENT_VERSION__,
  course: (level) => queryClient.fetchQuery(courseQuery(level)),
  lesson: (id) => queryClient.fetchQuery(lessonQuery(id)),
}, () => shownUser());

/** Học sinh đang hiện trên trang này. */
const shownUser = (): string | undefined => queryClient.getQueryData<Me | null>(['me'])?.username;
/** Đổi học sinh thì bỏ hết dữ liệu riêng của học sinh trước. Máy trường dùng chung. */
const forget = (client: QueryClient): void => { for (const key of ['progress', 'rank']) client.removeQueries({ queryKey: [key] }); };

const meQuery = {
  queryKey: ['me'],
  queryFn: async (): Promise<Me | null> => {
    const before = shownUser(), me = await api.me();
    // Tải lại mà thấy bạn khác đã đăng nhập ở tab khác.
    if (before !== undefined && before !== me?.username) forget(queryClient);
    return me;
  },
};
const isFromToday = (updatedAt: number): boolean => dayOf(new Date(updatedAt)) === dayOf(new Date());
/** Chuỗi ngày học tính theo hôm nay, nên tiến độ tải từ hôm trước là đã cũ: tải lại khi mở màn khác hoặc quay lại trang. */
const progressQuery = {
  queryKey: ['progress'], queryFn: () => api.progress(), refetchOnWindowFocus: true,
  staleTime: ({ state }: { state: { dataUpdatedAt: number } }) => (isFromToday(state.dataUpdatedAt) ? Infinity : 0),
};

export const useMe = () => useQuery(meQuery);
/** Cách xưng hô theo cấp học của học sinh đang đăng nhập. */
export const useVoice = (): Voice => VOICES[useMe().data?.class?.level ?? 'thcs'];
export const useProgress = () => useQuery(progressQuery).data;
/** Bạn cùng lớp học thêm lúc nào không biết, nên mở màn hay quay lại trang là tải lại. */
export const useRank = () => useQuery({ queryKey: ['rank'], queryFn: () => api.rank(), staleTime: 0, refetchOnWindowFocus: true });
export const useLesson = (id: string) => useQuery(lessonQuery(id));
const useLab = <T,>(id: string) => useQuery({ queryKey: ['lab', id], queryFn: () => getContent<T>(`labs/${id}.json`) });
export const useLab2d = (id: string) => useLab<Lab2dLesson>(id);
export const useLab3d = (id: string) => useLab<Lab3dLesson>(id);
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

export function useLogin() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: api.login,
    onSuccess: (me) => { forget(client); client.setQueryData<Me | null>(['me'], me); },
  });
}
export function useLogout() {
  const client = useQueryClient();
  return useMutation({ mutationFn: api.logout, onSuccess: () => { forget(client); client.setQueryData<Me | null>(['me'], null); } });
}
export const useChangePassword = () => useMutation({ mutationFn: api.changePassword });

/** Đổi ngay trên màn rồi mới gửi, để bấm là thấy. */
export function useSaveSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: api.saveSettings,
    onMutate: (change: Partial<Settings>) => client.setQueryData<Me | null>(['me'], (me) => me && { ...me, settings: { ...me.settings, ...change } }),
    onError: () => client.invalidateQueries({ queryKey: ['me'] }),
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
    onSuccess: () => client.invalidateQueries(progressQuery),
  });
}
