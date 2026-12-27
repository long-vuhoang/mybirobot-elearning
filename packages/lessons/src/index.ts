import { CAP_1 } from './catalog/cap1.ts';
import { CAP_2 } from './catalog/cap2.ts';
import { CAP_3 } from './catalog/cap3.ts';
import type { Lesson } from './types.ts';

export * from './check.ts';
export * from './types.ts';

/** Mọi bài theo thứ tự hiển thị. */
export const LESSONS: readonly Lesson[] = [...CAP_1, ...CAP_2, ...CAP_3];
