import { useEffect, useRef, useState } from 'react';
import { dominoSound } from '../../celebrate/index.ts';
import { lessMotion } from './motion.ts';

/** Chờ hai nốt chuông báo đúng kêu xong rồi mới bắt đầu đếm. */
const WAIT_MS = 380;
/** Hai tiếng domino gần nhau hơn mức này thì nghe thành tiếng rè. */
const SOUND_GAP_MS = 55;

/** Số chạy từ 0 lên target, từng 1 một, kèm tiếng domino. target tăng giữa chừng thì chạy tiếp. */
export function useCountUp(target: number, sound: boolean, stepMs = 70): number {
  const [shown, setShown] = useState(0), counting = useRef(false);
  useEffect(() => {
    if (shown >= target) { counting.current = false; return; }
    const timer = setTimeout(() => {
      counting.current = true;
      setShown(lessMotion() ? target : shown + 1);
      // Tải lại trang thì chưa có cú bấm nào, trình duyệt giữ tiếng lại rồi phát dồn ở lần bấm sau.
      if (sound && navigator.userActivation?.hasBeenActive !== false && shown % Math.ceil(SOUND_GAP_MS / stepMs) === 0) dominoSound(shown);
    }, counting.current ? stepMs : WAIT_MS);
    return () => clearTimeout(timer);
  }, [target, shown, sound, stepMs]);
  return shown;
}
