/** Góc phải trên của phòng thực hành: nút qua bài của tài khoản demo, bóng đèn gợi ý, nút đổi nền. */
import type { Lab2dLesson, Lab3dLesson, LabHints, VerifyTask } from 'contracts';
import { useEffect, useRef, useState } from 'react';
import { Button, Icon, IconButton } from 'ui';
import { useLocation } from 'wouter';
import { isTour, SHOW_DRAFTS, useCompleteLesson } from '../../data/index.ts';
import { HintButton } from '../../player/index.ts';
import { FullScreenButton, leaveTo, MailButton, ThemeButton } from '../../shell/index.ts';
import { TEXT } from './text.ts';
import './labTools.css';

export type LabLesson = Lab2dLesson | Lab3dLesson | VerifyTask;
export function LabTools({ lesson, username, again }: { lesson: LabLesson; username: string; /** Bài đã xong rồi, đang làm lại. */ again: boolean }) {
  // Phòng 2D có bảng chỉnh nằm ngay dưới bóng đèn. Gợi ý dời sang bên trái bảng đó, để vừa đọc vừa chỉnh được.
  const panel = lesson.kind !== 'lab2d' ? undefined : lesson.mode === 'code' ? 'wide' : 'narrow';
  const demo = SHOW_DRAFTS && isTour(username) && !again;
  return <div className="lab-tools" data-demo={demo || undefined} data-panel={panel}>{demo && <PassLab id={lesson.id} />}<LabHint hints={lesson.hints} /><FullScreenButton /><MailButton /><ThemeButton /></div>;
}

/** Chỉ tài khoản demo ở bản dùng thử: đi giới thiệu mà không muốn làm hết bài. Học sinh thật không có nút này. */
function PassLab({ id }: { id: string }) {
  const [, navigate] = useLocation(), complete = useCompleteLesson();
  return <button type="button" className="lab-pass" disabled={complete.isPending} onClick={() => complete.mutate(id, { onSuccess: () => leaveTo(navigate, '/lo-trinh') })}><span>{TEXT.passLab}</span><svg width={18} height={18} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 5l8 7-8 7zM12 5l8 7-8 7z" /></svg></button>;
}

/** Hai nấc: bấm bóng đèn ra câu chỉ hướng, bấm tiếp ra câu cụ thể hơn. Không che cả màn, để vừa đọc vừa làm. */
function LabHint({ hints }: { hints: LabHints }) {
  const [open, setOpen] = useState(false), [level, setLevel] = useState(0), box = useRef<HTMLDivElement>(null), more = level < hints.length - 1;
  const close = (): void => { setOpen(false); box.current?.querySelector<HTMLElement>('.hint-button')?.focus(); };
  useEffect(() => {
    if (!open) return;
    const press = (event: KeyboardEvent): void => { if (event.key === 'Escape') close(); };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  });
  return (
    <div ref={box} className="lab-bulb">
      <HintButton inline lit={open} expanded={open} disabled={false} onClick={() => (open ? close() : setOpen(true))} />
      {open && (
        <section className="lab-hint scalable" aria-label={TEXT.hintOf(level + 1, hints.length)}>
          <header><strong>{TEXT.hintOf(level + 1, hints.length)}</strong><IconButton label={TEXT.closeHint} onClick={close}><Icon name="close" size={18} /></IconButton></header>
          <p role="status">{hints[level]}</p>
          <Button kind="quiet" onClick={() => setLevel(more ? level + 1 : level - 1)}>{more ? TEXT.nextHint : TEXT.previousHint}</Button>
        </section>
      )}
    </div>
  );
}
