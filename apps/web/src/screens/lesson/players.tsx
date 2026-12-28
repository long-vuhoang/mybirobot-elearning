/** Mỗi loại bài một màn. Loại nào có trong BUILT_KINDS của phần data mà thiếu ở đây thì `npm run typecheck` báo lỗi. */
import { type ComponentType, lazy } from 'react';
import type { BuiltKind } from '../../data/index.ts';
import { Lab } from './lab2d.tsx';
import { PartFailed } from './NotBuilt.tsx';
import { ReviewRoom } from './review.tsx';
import { Theory } from './theory.tsx';

export interface LessonPlayerProps { id: string; /** Chương chứa bài này, no đếm từ 1. */ chapter: { id: string; no: number }; /** Hình của bài. */ picture: string; kid: boolean; /** Bài đã xong, đang ôn lại. */ again: boolean; startAt: number; /** Những câu đã bỏ qua lần trước. */ skipped: readonly string[]; /** Màn tải lúc vào bài đã đi hẳn. */ opened: boolean }
/** Phòng 3D kéo theo three.js và SDK nên tải riêng. Tải hỏng thì mời tải lại trang, không để màn trắng. */
const Robot = lazy(() => import('./lab3d.tsx').then(({ RobotLab }) => ({ default: RobotLab }), () => ({ default: PartFailed })));

/** Màn Kiểm định cũng vẽ robot bằng three.js, nhưng không nạp mô phỏng. */
const Check = lazy(() => import('./verify.tsx').then(({ VerifyRoom }) => ({ default: VerifyRoom }), () => ({ default: PartFailed })));

/** Tải trước phòng 3D và robot. Tải hỏng thì thôi, vào phòng sẽ tải lại và báo lỗi ở đó. */
export const warmRobot = (): Promise<() => void> => import('./lab3d.tsx').then(({ warmUp }) => warmUp(), () => () => undefined);

export const PLAYERS: Record<BuiltKind, ComponentType<LessonPlayerProps>> = { theory: Theory, lab2d: Lab, lab3d: Robot, verify: Check, review: ReviewRoom };
