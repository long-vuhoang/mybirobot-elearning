/** Nút X của mọi loại bài. Hỏi lại trước khi thoát, kể cả khi học sinh tải lại hay đóng trang giữa bài. */
import { useEffect, useRef, useState } from 'react';
import { Button, Icon, IconButton } from 'ui';
import { useLocation } from 'wouter';
import { useVoice } from '../../data/index.ts';
import { TEXT } from './text.ts';
import './exit.css';

/** note: chuyện gì xảy ra với phần đang làm dở. */
export function ExitButton({ note }: { note: keyof typeof TEXT.leave.notes }) {
  const [, navigate] = useLocation(), voice = useVoice(), box = useRef<HTMLDialogElement>(null), staying = useRef<HTMLButtonElement>(null), [asking, setAsking] = useState(false);
  // Hộp hỏi lúc tải lại hay đóng trang là của trình duyệt: web không đổi được câu chữ, và nó chỉ hiện khi đã có thao tác trên trang.
  useEffect(() => {
    const ask = (event: BeforeUnloadEvent): void => event.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, []);
  // Chọn sẵn nút ở lại: lỡ bấm Enter thì không mất gì. Không làm vậy thì trình duyệt chọn nút đầu tiên, là nút Thoát.
  useEffect(() => { if (asking) { box.current?.showModal(); staying.current?.focus(); } }, [asking]);
  const stay = (): void => box.current?.close();
  return (
    <>
      <IconButton label={TEXT.leave.open} aria-haspopup="dialog" onClick={() => setAsking(true)}><Icon name="close" size={22} /></IconButton>
      {asking && (
        // Bấm phím Esc hoặc bấm ra ngoài đều là ở lại.
        // biome-ignore lint/a11y/useKeyWithClickEvents: hộp thoại đã tự đóng bằng phím Esc
        <dialog ref={box} className="leave" aria-labelledby="leave-title" aria-describedby="leave-note" onClose={() => setAsking(false)} onClick={(event) => { if (event.target === event.currentTarget) stay(); }}>
          <div className="leave-inner scalable">
            <h2 id="leave-title">{TEXT.leave.title}</h2>
            <p id="leave-note" className="muted">{TEXT.leave.notes[note](voice)}</p>
            <div className="leave-actions">
              <Button kind="quiet" onClick={() => navigate('/lo-trinh')}>{TEXT.leave.go}</Button>
              <Button ref={staying} onClick={stay}>{TEXT.leave.stay}</Button>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
