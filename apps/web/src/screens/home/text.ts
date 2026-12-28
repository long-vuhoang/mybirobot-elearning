import { COMMON, type Voice } from '../../lang/index.ts';

export const TEXT = {
  ...COMMON,
  hello: (name: string) => `Chào ${name}`,
  chapterLine: (no: number, title: string) => `Chương ${no}: ${title}`,
  stepOf: (step: number, all: number) => `Bước ${step} trên ${all}`,
  allDone: (v: Voice) => `${v.You} đã học hết lộ trình`,
  yourPath: (v: Voice) => `Lộ trình của ${v.you}`,
  filterLabel: 'Lọc theo loại bài',
  filters: { all: 'Tất cả', theory: 'Lý thuyết', lab2d: '2D', lab3d: '3D' },
  doneOf: (done: number, all: number) => `Đã xong ${done} trên ${all} bài`,
  done: 'Đã xong',
  lessonCount: (n: number) => `${n} bài`,
  reviewNote: 'Tính điểm chương',
  streakNone: 'Chuỗi ngày học',
  streakToday: 'Hôm nay đã học. Mai gặp lại nhé.',
  streakWaiting: 'Trả lời đúng một câu hôm nay để nối tiếp chuỗi.',
  streakStart: 'Trả lời đúng một câu để bắt đầu chuỗi.',
  weekDays: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
  studied: 'có học',
  notStudied: 'chưa học',
} as const;
