/** Khung chung của màn kết thúc, cần làm lại, chuỗi ngày và lên hạng: hình trên bệ nếu có, tiêu đề, nội dung, nút ở đáy. */
import type { ReactNode } from 'react';
import { pictureUrl } from '../../pictures/index.ts';
import { MailButton } from '../../shell/index.ts';
import './finish.css';

export function FinishFrame({ picture, art, title, label, kid, actions, children }: { /** Tên hình của bài. */ picture?: string; /** Hình khác thay cho hình của bài. */ art?: ReactNode; title: ReactNode; /** Tiêu đề cho máy đọc màn hình, khi chữ trên màn còn đang đổi. */ label?: string; kid: boolean; actions: ReactNode; children: ReactNode }) {
  return (
    <main className="finish" data-kid={kid || undefined}>
      <MailButton corner />
      <div className="finish-body scalable">
        {(picture || art) && <div className="finish-art">{picture ? <img src={pictureUrl(picture)} alt="" /> : art}<i aria-hidden="true" /></div>}
        <h1 aria-label={label}>{title}</h1>
        {children}
      </div>
      <div className="finish-actions scalable">{actions}</div>
    </main>
  );
}
