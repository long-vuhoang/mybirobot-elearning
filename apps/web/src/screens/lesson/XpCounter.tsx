/** Số XP của các câu vừa làm, nhảy từng 1 ở góc phải. Ôn lại bài cũ thì số vẫn nhảy, dù XP thật không đổi. Nằm ngoài trình phát, nên sang câu mới số vẫn chạy tiếp. */
import { useEffect, useRef, useState } from 'react';
import { Icon } from 'ui';
import { dominoSound } from '../../celebrate/index.ts';
import { lessMotion } from './motion.ts';
import { TEXT } from './text.ts';
import './xp.css';

/** Chờ hai nốt chuông báo đúng kêu xong rồi mới bắt đầu đếm. */
const WAIT_MS = 380;
const STEP_MS = 70;

export function XpCounter({ earned, sound }: { earned: number; sound: boolean }) {
  const [shown, setShown] = useState(0), counting = useRef(false), left = earned - shown;
  useEffect(() => {
    if (left <= 0) { counting.current = false; return; }
    const timer = setTimeout(() => {
      counting.current = true;
      setShown(lessMotion() ? earned : shown + 1);
      if (sound) dominoSound(shown);
    }, counting.current ? STEP_MS : WAIT_MS);
    return () => clearTimeout(timer);
  }, [earned, left, shown, sound]);
  return (
    <>
      {/* Máy đọc màn hình chỉ đọc số cuối, không đọc từng số đang nhảy. */}
      <p className="sr-only" role="status">{earned > 0 && TEXT.xpEarned(earned)}</p>
      {shown > 0 && <div className="xp-count" data-counting={left > 0 || undefined} aria-hidden="true"><span className="scalable"><b key={shown}>{shown}</b><Icon name="xp" size={22} /></span></div>}
    </>
  );
}
