import type { ReactNode } from 'react';
import { Mark } from './marks.tsx';

const ICONS = { ok: 'done', retry: 'warn', plain: 'info' } as const, ROLES = { ok: 'status', retry: 'alert', plain: 'note' } as const;
/** Dải báo ngay trong trang. Có cả biểu tượng và chữ, không chỉ dựa vào màu. plain là lời dặn, không phải chuyện vừa xảy ra. */
export const Note = ({ tone, title, children }: { tone: keyof typeof ICONS; title: string; children: ReactNode }) => <div className="ad-note" data-tone={tone} role={ROLES[tone]}><Mark name={ICONS[tone]} size={22} /><div><strong>{title}</strong>{typeof children === 'string' ? <p>{children}</p> : children}</div></div>;
