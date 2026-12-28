/** Nội dung bài học, đọc một lần lúc khởi động. Cùng thư mục và cùng cách tính phiên bản với web, nên hai bên luôn nói về một nội dung. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Course, LessonKind, LessonRef, Level, PolicyPack, PolicyVerify, ReviewLesson, TheoryLesson, VerifyLesson } from 'contracts';
import { readPublicContent } from '../../../tools/public-content.ts';
import type { VerifySource } from './verifying.ts';

/** Loại bài web đã có màn để học. Phải khớp BUILT_KINDS ở apps/web/src/data/course.ts. */
const BUILT_KINDS: readonly LessonKind[] = ['theory', 'lab2d', 'lab3d', 'verify', 'review'];

export interface Track { course: Course; lessons: LessonRef[]; at: Map<string, number> }
export interface Content {
  version: string;
  /** Bản duyệt: hiện cả chương chưa đủ nội dung, và cho bỏ qua bài chưa có màn. Không bật ở nơi có học sinh thật. */
  drafts: boolean;
  track(level: Level): Track;
  /** null khi bài chưa soạn hoặc không phải bài lý thuyết. */
  theory(id: string): TheoryLesson | null;
  /** Ngân hàng câu ôn, có cả đáp án. Chỉ được dùng ở đây, không gửi nguyên một câu nào xuống trình duyệt. */
  review(id: string): ReviewLesson | null;
  /** Bài kiểm định có cả đáp án, kèm số liệu của gói policy. Cũng chỉ được dùng ở đây. */
  verify(id: string): VerifySource | null;
}

/** Bản phát hành ẩn cả chương còn bài chưa soạn hoặc chưa có màn, giống visibleCourse của web. Khác nhau thì học sinh kẹt ở bài không nhìn thấy. */
const visible = (course: Course, drafts: boolean): Course => (drafts ? course : { ...course, chapters: course.chapters.filter(({ lessons }) => lessons.every(({ status, kind }) => status === 'ready' && BUILT_KINDS.includes(kind))) });

export function trackOf(course: Course): Track {
  const lessons = course.chapters.flatMap((chapter) => chapter.lessons);
  return { course, lessons, at: new Map(lessons.map(({ id }, i) => [id, i])) };
}

export function openContent({ drafts }: { drafts: boolean }): Content {
  const root = new URL('../../../content/', import.meta.url), policies = new URL('../../../policies/', import.meta.url), raw = <T>(path: string, from = root): T => JSON.parse(readFileSync(new URL(path, from), 'utf8')) as T;
  const { version, files } = readPublicContent(fileURLToPath(root)), read = <T>(path: string): T => JSON.parse(files.get(path)!.toString('utf8')) as T;
  const tracks = new Map((['lop5', 'thcs', 'thpt'] as const).map((level) => [level, trackOf(visible(read<Course>(`course.${level}.json`), drafts))]));
  const lessons = new Map<string, TheoryLesson>(), reviews = new Map<string, ReviewLesson>(), verifies = new Map<string, VerifySource>();
  for (const { lessons: refs } of tracks.values()) for (const { id, kind, status } of refs) {
    if (status !== 'ready') continue;
    if (kind === 'theory') lessons.set(id, read<TheoryLesson>(`lessons/${id}.json`));
    // Đọc thẳng từ đĩa, vì readPublicContent cố ý bỏ ngân hàng câu ôn và đáp án bài kiểm định ra ngoài.
    if (kind === 'review') reviews.set(id, raw<ReviewLesson>(`banks/${id}.json`));
    if (kind === 'verify') {
      const lesson = raw<VerifyLesson>(`labs/${id}.json`), { verify } = raw<PolicyPack>(`${lesson.policyId}/policy.json`, policies);
      verifies.set(id, { lesson, report: raw<PolicyVerify>(`${lesson.policyId}/${verify}`, policies) });
    }
  }
  return { version, drafts, track: (level) => tracks.get(level)!, theory: (id) => lessons.get(id) ?? null, review: (id) => reviews.get(id) ?? null, verify: (id) => verifies.get(id) ?? null };
}
