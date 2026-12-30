import type { ReactNode } from 'react';
import { Mark } from './marks.tsx';

/** Dải báo ngay trong trang. Có cả biểu tượng và chữ, không chỉ dựa vào màu. */
export const Note = ({ tone, title, children }: { tone: 'ok' | 'retry'; title: string; children: ReactNode }) => <div className="ad-note" data-tone={tone} role={tone === 'ok' ? 'status' : 'alert'}><Mark name={tone === 'ok' ? 'done' : 'warn'} size={22} /><div><strong>{title}</strong>{typeof children === 'string' ? <p>{children}</p> : children}</div></div>;
