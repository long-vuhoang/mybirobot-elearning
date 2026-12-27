/** Hàm thuần trên lộ trình, dùng chung cho Trang chủ, Lộ trình và dữ liệu giả. */
import type { Chapter, Course, LessonKind, LessonRef, Progress } from 'contracts';

/** Loại bài web đã có màn để học. Mỗi giai đoạn dựng xong thì thêm loại của giai đoạn đó. */
export const BUILT_KINDS: readonly LessonKind[] = ['theory'];

/** Bản phát hành ẩn cả chương còn bài chưa có nội dung hoặc chưa có màn để học. Bản phát triển và bản duyệt hiện hết. */
export function visibleCourse(course: Course, showDrafts: boolean, built = BUILT_KINDS): Course {
  return showDrafts ? course : { ...course, chapters: course.chapters.filter((chapter) => chapter.lessons.every((lesson) => lesson.status === 'ready' && built.includes(lesson.kind))) };
}

export const lessonsOf = (course: Course): LessonRef[] => course.chapters.flatMap((chapter) => chapter.lessons);
export const isLab = (lesson: LessonRef): boolean => lesson.kind === 'lab2d' || lesson.kind === 'lab3d' || lesson.kind === 'verify';
/** Năm màu chương, chương 6 quay lại màu 1. */
export const hueOf = (chapterIndex: number): number => (chapterIndex % 5) + 1;
export const doneIn = (chapter: Chapter, progress: Progress): number => chapter.lessons.filter((lesson) => progress.lessons[lesson.id]?.status === 'done').length;

export function findLesson(course: Course, id: string | undefined): { chapter: Chapter; chapterIndex: number; lesson: LessonRef } | null {
  for (const [chapterIndex, chapter] of course.chapters.entries()) {
    const lesson = chapter.lessons.find((l) => l.id === id);
    if (lesson) return { chapter, chapterIndex, lesson };
  }
  return null;
}

/** "Nguyễn Hà My" thành "Hà My": tên đệm cuối và tên, cùng cách với tên đăng nhập. */
export const shortName = (fullName: string): string => fullName.trim().split(/\s+/).slice(-2).join(' ');
