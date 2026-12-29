import type { ReactNode } from 'react';
import { TEXT } from './text.ts';
/** Bảng bên phải. Màn thấp thì bảng cuộn được, nên phải tới được bằng phím để cuộn, dù bên trong có khi không có nút nào. */
// biome-ignore lint/a11y/noNoninteractiveTabindex: vùng cuộn phải nhận được bàn phím, axe bắt buộc điều này.
export const Card = ({ children }: { children: ReactNode }) => <aside className="lap-card scalable" aria-label={TEXT.card} tabIndex={0}>{children}</aside>;
