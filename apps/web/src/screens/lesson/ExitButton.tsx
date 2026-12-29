/** Nút X của mọi loại bài. Hỏi lại trước khi thoát, kể cả khi học sinh bấm Quay lại, tải lại hay đóng trang giữa bài. */
import { useEffect, useRef, useState } from 'react';
import { Button, Icon, IconButton } from 'ui';
import { useLocation } from 'wouter';
import { useVoice } from '../../data/index.ts';
import { leaveTo, previousPath } from '../../shell/index.ts';
import { TEXT } from './text.ts';
import './exit.css';

/** Vào bài thì đặt thêm một mốc cùng địa chỉ lên trên lịch sử. Bấm Quay lại chỉ lùi khỏi mốc đó, bài vẫn còn nguyên trên màn để hỏi.
 *  Chưa bấm gì trong bài thì Chrome bỏ qua mốc này và lùi hẳn ra: lúc đó cũng chưa có gì để mất. */
const placeMark = (): void => {
  // Bấm Tiến vào lại một bài đã thoát thì chỉ còn mốc, bên dưới không phải bài này. Phải đặt mốc mới, nếu không Quay lại sẽ ra thẳng mà không hỏi.
  const under = previousPath(), marked = (history.state as { inLesson?: true } | null)?.inLesson && (under === null || under === location.pathname);
  if (!marked) history.pushState({ inLesson: true }, '');
};

/** note: chuyện gì xảy ra với phần đang làm dở. */
export function ExitButton({ note }: { note: keyof typeof TEXT.leave.notes }) {
  const [, navigate] = useLocation(), voice = useVoice(), box = useRef<HTMLDialogElement>(null), staying = useRef<HTMLButtonElement>(null), [asking, setAsking] = useState(false);
  // Hộp hỏi lúc tải lại hay đóng trang là của trình duyệt: web không đổi được câu chữ, và nó chỉ hiện khi đã có thao tác trên trang.
  useEffect(() => {
    const ask = (event: BeforeUnloadEvent): void => event.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, []);
  useEffect(() => {
    const here = location.pathname;
    placeMark();
    const back = (): void => {
      if (location.pathname !== here) return;
      placeMark();
      setAsking(true);
    };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);
  // Chọn sẵn nút ở lại: lỡ bấm Enter thì không mất gì. Không làm vậy thì trình duyệt chọn nút đầu tiên, là nút Thoát.
  useEffect(() => { if (asking) { box.current?.showModal(); staying.current?.focus(); } }, [asking]);
  const go = (): void => leaveTo(navigate, '/lo-trinh');
  // Sự kiện close tới chậm một nhịp. Chờ nó thì lần Quay lại bấm ngay sau đó bị nó đè mất.
  const stay = (): void => { box.current?.close(); setAsking(false); };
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
              <Button kind="quiet" onClick={go}>{TEXT.leave.go}</Button>
              <Button ref={staying} onClick={stay}>{TEXT.leave.stay}</Button>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
