/** Dữ liệu cho các màn: nội dung tĩnh và API, đều qua bộ nhớ đệm của React Query. */
import type { Course, Level, Me, Progress, Settings, StepAttempt, TheoryLesson } from 'contracts';
import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { VOICES, type Voice } from '../lang/index.ts';
import { visibleCourse } from './course.ts';
import { createFakeApi } from './fake.ts';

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
});

const meQuery = { queryKey: ['me'], queryFn: () => api.me() };
const progressQuery = { queryKey: ['progress'], queryFn: () => api.progress() };

export const useMe = () => useQuery(meQuery);
/** Cách xưng hô theo cấp học của học sinh đang đăng nhập. */
export const useVoice = (): Voice => VOICES[useMe().data?.class?.level ?? 'thcs'];
export const useProgress = () => useQuery(progressQuery).data;
export const useLesson = (id: string) => useQuery(lessonQuery(id));
/** Tải sẵn bài kế tiếp để bấm Học tiếp là vào ngay. */
export const prefetchLesson = (id: string): Promise<void> => queryClient.prefetchQuery(lessonQuery(id));

/** Lộ trình và tiến độ của học sinh đang đăng nhập. */
export function useCourse(level: Level) {
  const course = useQuery(courseQuery(level)), progress = useQuery(progressQuery);
  return {
    data: course.data && progress.data ? { course: course.data, progress: progress.data } : null,
    failed: course.isError || progress.isError,
    retry: () => { void course.refetch(); void progress.refetch(); },
  };
}

export function useLogin() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: api.login,
    onSuccess: (me) => { client.removeQueries({ queryKey: ['progress'] }); client.setQueryData<Me | null>(['me'], me); },
  });
}
export function useLogout() {
  const client = useQueryClient();
  return useMutation({ mutationFn: api.logout, onSuccess: () => { client.removeQueries({ queryKey: ['progress'] }); client.setQueryData<Me | null>(['me'], null); } });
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

export async function sendAttempt(lessonId: string, attempt: StepAttempt): Promise<void> {
  await api.sendAttempts(lessonId, [attempt]);
  // Câu đúng đầu tiên trong ngày làm chuỗi ngày học dài thêm.
  if (attempt.correct && !queryClient.getQueryData<Progress>(progressQuery.queryKey)?.streak.today) await queryClient.invalidateQueries(progressQuery);
}
export function saveStep(lessonId: string, stepIndex: number): void {
  queryClient.setQueryData<Progress>(['progress'], (progress) =>
    progress?.next?.lessonId === lessonId ? { ...progress, next: { ...progress.next, stepIndex } } : progress);
  void api.saveStep(lessonId, stepIndex);
}
export const useCompleteLesson = () => {
  const client = useQueryClient();
  return useMutation({ mutationFn: api.completeLesson, onSuccess: (progress) => client.setQueryData(['progress'], progress) });
};
