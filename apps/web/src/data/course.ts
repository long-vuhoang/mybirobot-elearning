/** Hàm thuần trên lộ trình, dùng chung cho Trang chủ, Lộ trình và dữ liệu giả. */
import type { Chapter, Course, LessonKind, LessonRef, Progress } from 'contracts';
import { chapterScore, PRACTICE_WEIGHT, REVIEW_WEIGHT, scoreLabel } from 'scoring';

/** Loại bài web đã có màn để học. Thêm loại vào đây thì phải thêm màn vào screens/lesson/players.tsx. */
export const BUILT_KINDS = ['theory', 'lab2d', 'lab3d', 'verify', 'review'] as const satisfies readonly LessonKind[];
export type BuiltKind = (typeof BUILT_KINDS)[number];
export const isBuilt = (kind: LessonKind): kind is BuiltKind => (BUILT_KINDS as readonly LessonKind[]).includes(kind);

/** Bản phát hành ẩn cả chương còn bài chưa có nội dung hoặc chưa có màn để học. Bản phát triển và bản duyệt hiện hết. */
export function visibleCourse(course: Course, showDrafts: boolean, built: readonly LessonKind[] = BUILT_KINDS): Course {
  return showDrafts ? course : { ...course, chapters: course.chapters.filter((chapter) => chapter.lessons.every((lesson) => lesson.status === 'ready' && built.includes(lesson.kind))) };
}

export const lessonsOf = (course: Course): LessonRef[] => course.chapters.flatMap((chapter) => chapter.lessons);
export const isLab = (lesson: LessonRef): boolean => lesson.kind === 'lab2d' || lesson.kind === 'lab3d' || lesson.kind === 'verify';
/** Năm màu chương, chương 6 quay lại màu 1. */
export const hueOf = (chapterIndex: number): number => (chapterIndex % 5) + 1;
export const doneIn = (chapter: Chapter, progress: Progress): number => chapter.lessons.filter((lesson) => progress.lessons[lesson.id]?.status === 'done').length;

/** Playground mở khi học sinh đã xong mọi bài đang hiện trong lộ trình. */
export interface Unlocking { open: boolean; done: number; all: number }
export function unlockingOf(course: Course, progress: Progress): Unlocking { const all = lessonsOf(course), done = all.filter(({ id }) => progress.lessons[id]?.status === 'done').length; return { open: all.length > 0 && done === all.length, done, all: all.length }; }

type ChapterProgress = Progress['chapters'][string];
export interface ScorePart { points: string; most: number }
/** Hai phần của điểm chương, để học sinh thấy điểm từ đâu ra. null khi chưa có điểm, và luôn là null với lớp 5. */
export function scoreParts({ correct, questions, stars, maxStars, score }: ChapterProgress): { review: ScorePart; practice: ScorePart } | null {
  if (correct === null || score === null) return null;
  // Mỗi câu ôn là nửa điểm nên phần ôn không bị làm tròn, và hai số này cộng lại luôn đúng bằng điểm chương.
  const points = (part: { correct: number; stars: number }): string => scoreLabel('thcs', chapterScore({ questions, maxStars, ...part }));
  return { review: { points: points({ correct, stars: 0 }), most: REVIEW_WEIGHT }, practice: { points: points({ correct: 0, stars }), most: PRACTICE_WEIGHT } };
}

export function findLesson(course: Course, id: string | undefined): { chapter: Chapter; chapterIndex: number; lesson: LessonRef } | null {
  for (const [chapterIndex, chapter] of course.chapters.entries()) {
    const lesson = chapter.lessons.find((l) => l.id === id);
    if (lesson) return { chapter, chapterIndex, lesson };
  }
  return null;
}

/** "Nguyễn Hà My" thành "Hà My": tên đệm cuối và tên, cùng cách với tên đăng nhập. */
export const shortName = (fullName: string): string => fullName.trim().split(/\s+/).slice(-2).join(' ');
