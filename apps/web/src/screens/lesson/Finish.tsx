/** Màn kết thúc, dùng cho mọi loại bài: XP chạy lên rồi hiện một câu cổ vũ. Bài đã có XP từ trước thì nói rõ, không chạy số. */
import type { Level } from 'contracts';
import { useState } from 'react';
import { Button, Icon } from 'ui';
import { Redirect, useLocation } from 'wouter';
import { useHistoryState } from 'wouter/use-browser-location';
import { findLesson, firstStreakToday, useCourse, useMe, useVoice } from '../../data/index.ts';
import { LoadFailed } from '../../shell/index.ts';
import { FinishFrame } from './FinishFrame.tsx';
import { StreakRoom } from './StreakRoom.tsx';
import { TEXT } from './text.ts';
import { useCountUp } from './useCountUp.ts';

/** Đi theo lịch sử trình duyệt nên tải lại trang vẫn còn. gained: XP thật vừa được cộng. first: lần đầu xong bài, Lộ trình sẽ cho sao rơi. */
export interface FinishState { gained: number; first: boolean; /** Đang ở màn chuỗi ngày, ngay sau màn XP. */ streak?: boolean }
/** Bài thực hành được tới 60 XP. Số lớn thì đếm nhanh hơn để không phải chờ lâu. */
const LONGEST_MS = 1800, stepFor = (gained: number): number => Math.max(30, Math.min(70, LONGEST_MS / gained));

export function Finish({ id, level }: { id: string; level: Level }) {
  const [, navigate] = useLocation(), username = useMe().data?.username ?? '', state = useHistoryState() as Partial<FinishState> | null, { data, failed, retry } = useCourse(level);
  if (failed) return <LoadFailed retry={retry} />;
  if (!data) return null;
  const lesson = findLesson(data.course, id)?.lesson;
  // Mở thẳng đường dẫn này, chưa học gì, thì về Lộ trình.
  if (!lesson || state?.gained === undefined) return <Redirect to="/lo-trinh" replace />;
  const { gained, first = false } = state, { streak } = data.progress, kid = level === 'lop5';
  const toPath = (): void => navigate('/lo-trinh', { replace: true, state: { finished: id, first } });
  if (state.streak) return <StreakRoom streak={streak} kid={kid} onward={toPath} />;
  // Bài đầu tiên trong ngày làm chuỗi dài thêm thì xem chuỗi đã rồi mới về.
  const onward = (): void => { if (streak.today && firstStreakToday(username)) navigate(`/hoc/${id}/xong`, { replace: true, state: { gained, first, streak: true } satisfies FinishState }); else toPath(); };
  return <FinishRoom picture={lesson.picture} title={lesson.title} kid={kid} gained={gained} first={first} onward={onward} />;
}

function FinishRoom({ picture, title, kid, gained, first, onward }: { picture: string; title: string; kid: boolean; gained: number; first: boolean; onward(): void }) {
  const voice = useVoice(), sound = useMe().data?.settings.sound !== 'off';
  const shown = useCountUp(gained, sound, stepFor(gained)), [cheer] = useState(() => TEXT.cheers[Math.floor(Math.random() * TEXT.cheers.length)]!);
  return (
    <FinishFrame picture={picture} title={first ? TEXT.finished : TEXT.practised} kid={kid}
      // Chọn sẵn nút để học bằng bàn phím thì bấm Enter là đi tiếp.
      actions={<Button autoFocus onClick={onward}>{TEXT.onward}</Button>}>
      <p className="muted">{title}</p>
      {gained > 0 ? (
        <>
          <p className="sr-only" role="status">{TEXT.xpGained(gained)} {cheer(voice)}</p>
          <div className="finish-xp" data-counting={shown < gained || undefined} aria-hidden="true"><b key={shown}>+{shown}</b><Icon name="xp" size={34} /><span>XP</span></div>
          <p className="finish-cheer" data-shown={shown >= gained || undefined} aria-hidden="true">{cheer(voice)}</p>
        </>
      ) : <p className="finish-had">{TEXT.hadXp(voice)}</p>}
    </FinishFrame>
  );
}
