/** Số XP của các câu vừa làm, nhảy từng 1 ở góc phải. Ôn lại bài cũ thì số vẫn nhảy, dù XP thật không đổi. Nằm ngoài trình phát, nên sang câu mới số vẫn chạy tiếp. */
import { Icon } from 'ui';
import { TEXT } from './text.ts';
import { useCountUp } from './useCountUp.ts';
import './xp.css';

export function XpCounter({ earned, sound }: { earned: number; sound: boolean }) {
  const shown = useCountUp(earned, sound);
  return (
    <>
      {/* Máy đọc màn hình chỉ đọc số cuối, không đọc từng số đang nhảy. */}
      <p className="sr-only" role="status">{earned > 0 && TEXT.xpEarned(earned)}</p>
      {shown > 0 && <div className="xp-count" data-counting={shown < earned || undefined} aria-hidden="true"><span className="scalable"><b key={shown}>{shown}</b><Icon name="xp" size={22} /></span></div>}
    </>
  );
}
