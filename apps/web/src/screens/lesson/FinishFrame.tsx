/** Khung chung của màn kết thúc và màn cần làm lại: hình của bài trên bệ, tiêu đề, nội dung, nút ở đáy. */
import type { ReactNode } from 'react';
import { pictureUrl } from '../../pictures/index.ts';
import './finish.css';

export function FinishFrame({ picture, title, kid, actions, children }: { picture: string; title: string; kid: boolean; actions: ReactNode; children: ReactNode }) {
  return (
    <main className="finish" data-kid={kid || undefined}>
      <div className="finish-body scalable">
        <div className="finish-art"><img src={pictureUrl(picture)} alt="" /><i aria-hidden="true" /></div>
        <h1>{title}</h1>
        {children}
      </div>
      <div className="finish-actions scalable">{actions}</div>
    </main>
  );
}
