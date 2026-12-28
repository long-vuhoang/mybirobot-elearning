/** Mỗi loại bài một màn. Loại nào có trong BUILT_KINDS của phần data mà thiếu ở đây thì `npm run typecheck` báo lỗi. */
import type { ComponentType } from 'react';
import type { BuiltKind } from '../../data/index.ts';
import { Lab } from './lab2d.tsx';
import { Theory } from './theory.tsx';

export interface LessonPlayerProps { id: string; kid: boolean; /** Bài đã xong, đang học lại. */ again: boolean; startAt: number }
export const PLAYERS: Record<BuiltKind, ComponentType<LessonPlayerProps>> = { theory: Theory, lab2d: Lab };
