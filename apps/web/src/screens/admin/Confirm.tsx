/** Hỏi lại trước khi mở một phiếu cho lớp. Luôn phải xác nhận có thầy cô ở đó và đã báo phụ huynh, theo docs/16. */
import { type ReactNode, useState } from 'react';
import { Button } from 'ui';
import { TEXT } from './text.ts';

export function Confirm({ title, children, problem, busy, onYes, onNo }: { title: string; children?: ReactNode; problem: string | null; busy: boolean; onYes(): void; onNo(): void }) {
  const [supervised, setSupervised] = useState(false), [parentsTold, setParentsTold] = useState(false), T = TEXT.survey;
  return (
    <section className="ad-box" aria-labelledby="ad-confirm">
      <h2 id="ad-confirm">{title}</h2>
      {children}
      <p>{T.anonymous}</p>
      <p>{T.purpose}</p>
      <div>
        <label className="ad-agree"><input type="checkbox" checked={supervised} onChange={(event) => setSupervised(event.target.checked)} />{T.supervised}</label>
        <label className="ad-agree"><input type="checkbox" checked={parentsTold} onChange={(event) => setParentsTold(event.target.checked)} />{T.parentsTold}</label>
      </div>
      {problem && <p className="form-error" role="alert">{problem}</p>}
      <div className="ad-row"><Button disabled={!supervised || !parentsTold || busy} onClick={onYes}>{T.yes}</Button><Button kind="quiet" disabled={busy} onClick={onNo}>{TEXT.never}</Button></div>
    </section>
  );
}
/** Điều nhà trường vừa xác nhận, gửi kèm khi mở phiếu. */
export const OPENED = { open: true, supervised: true, parentsTold: true } as const, SHUT = { open: false } as const;
