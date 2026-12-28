import { COMMON } from '../../lang/index.ts';

export const TEXT = {
  ...COMMON,
  chapterNo: (no: number) => `Chương ${no}`,
  lessonsTotal: (n: number) => `${n} bài học`,
  labsTotal: (n: number) => `${n} bài thực hành`,
  state: { done: 'đã xong', current: 'đang học', locked: 'chưa mở' },
  starsEarned: (n: number) => `Đạt ${n} trên 3 sao`,
  atStep: (step: number, all: number) => `đang ở bước ${step} trên ${all}`,
  backToCurrent: 'Về bài đang học',
  learnAgain: 'Học lại',
} as const;
