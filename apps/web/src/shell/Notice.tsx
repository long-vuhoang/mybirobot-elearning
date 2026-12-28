import type { ReactNode } from 'react';
import { Button } from 'ui';
import { TEXT } from './text.ts';
import './shell.css';

/** Màn báo tin ngắn, ghép từ thành phần có sẵn: không tải được, không tìm thấy, chưa mở. */
export function Notice({ title, note, children }: { title: string; note?: string; children?: ReactNode }) {
  return <main className="notice"><h1>{title}</h1>{note && <p className="muted">{note}</p>}{children}</main>;
}
export const LoadFailed = ({ retry }: { retry(): void }) => <Notice title={TEXT.loadFailed} note={TEXT.loadFailedNote}><Button onClick={retry}>{TEXT.tryAgain}</Button></Notice>;
