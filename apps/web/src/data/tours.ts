/** Ba tài khoản demo để đi giới thiệu sản phẩm. Mỗi lần bấm vào là học sinh mới tinh: xem phần chào, hướng dẫn, học ba bài ngắn, rồi mọi bài và Playground mở ra. Chỉ có ở bản dùng thử. */
import type { Course, Level, LessonRef } from 'contracts';
import { lessonsOf } from './course.ts';

export interface DemoUser { name: string; username: string; className: string; grade: number; level: Level }
/** Theo thứ tự học: một bài lý thuyết của chương 1, một bài ghép khối hoặc viết code. Hai bài cuối là học tăng cường 2D và thực hành 3D, cùng mở, xong một bài là đủ. */
export const TOUR_LESSONS: Record<Level, readonly [theory: string, code: string, lab2d: string, lab3d: string]> = {
  lop5: ['lop5.c1.b1', 'lop5.c4.b2', 'lop5.c5.b3', 'lop5.c5.b4'],
  thcs: ['thcs.c1.b1', 'thcs.c1.b3', 'thcs.c5.b2', 'thcs.c5.b3'],
  thpt: ['thpt.c1.b1', 'thpt.c1.b3', 'thpt.c3.b3', 'thpt.c5.b2'],
};
export const TOUR_USERS: readonly DemoUser[] = [
  { name: 'Đỗ Gia Bảo', username: 'demo.5a', className: '5A', grade: 5, level: 'lop5' },
  { name: 'Vũ Khánh Linh', username: 'demo.8a', className: '8A', grade: 8, level: 'thcs' },
  { name: 'Phạm Minh Khôi', username: 'demo.11b', className: '11B', grade: 11, level: 'thpt' },
];
export const isTour = (username: string): boolean => TOUR_USERS.some((user) => user.username === username);

type Done = Record<string, number | null>;
/** Những bài đang mở trên đường ngắn. Rỗng: đã học đủ ba bài. */
export function openOnTour(course: Course, done: Done): LessonRef[] {
  const [theory, code, ...choices] = TOUR_LESSONS[course.level], step = [[theory], [code], choices].find((ids) => !ids.some((id) => id in done)) ?? [];
  return lessonsOf(course).filter(({ id }) => step.includes(id));
}
/** Học đủ ba bài thì coi như đã học hết, để bài nào cũng vào xem được. */
export const doneOnTour = (course: Course, done: Done): Done => (openOnTour(course, done).length ? done : Object.fromEntries(lessonsOf(course).map(({ id }) => [id, done[id] ?? null])));
