/** Màn kết thúc, dùng cho mọi loại bài: XP chạy lên rồi hiện một câu cổ vũ. Bài đã có XP từ trước thì nói rõ, không chạy số. */
import type { Level } from 'contracts';
import { useEffect, useState } from 'react';
import { Button, Icon } from 'ui';
import { Redirect, useLocation } from 'wouter';
import { useHistoryState } from 'wouter/use-browser-location';
import { finishSound } from '../../celebrate/index.ts';
import { findLesson, firstStreakToday, useCourse, useMe, useRank, useVoice } from '../../data/index.ts';
import { climbOf } from '../../rank/index.ts';
import { leaveTo, LoadFailed } from '../../shell/index.ts';
import { ClimbRoom } from './ClimbRoom.tsx';
import { FinishFrame } from './FinishFrame.tsx';
import { StreakRoom } from './StreakRoom.tsx';
import type { ResultState } from './Result.tsx';
import { TEXT } from './text.ts';
import { useCountUp } from './useCountUp.ts';
import { useOfficial } from './useOfficial.ts';

/** Đi theo lịch sử trình duyệt nên tải lại trang vẫn còn. gained: XP thật vừa được cộng. first: lần đầu xong bài, Lộ trình sẽ cho sao rơi. */
export interface FinishState { gained: number; first: boolean; /** Đang ở màn nào sau màn XP. */ after?: 'streak' | 'climb' }
/** Bài thực hành được tới 60 XP. Số lớn thì đếm nhanh hơn để không phải chờ lâu. */
const LONGEST_MS = 1800, stepFor = (gained: number): number => Math.max(30, Math.min(70, LONGEST_MS / gained));

export function Finish({ id, level }: { id: string; level: Level }) {
  const [, navigate] = useLocation(), username = useMe().data?.username ?? '', state = useHistoryState() as Partial<ResultState> | null, official = useOfficial(state), { data, failed, retry } = useCourse(level), rank = useRank();
  if (failed) return <LoadFailed retry={retry} />;
  if (!data) return null;
  const lesson = findLesson(data.course, id)?.lesson;
  // Mở thẳng đường dẫn này, chưa học gì, thì về Lộ trình.
  if (!lesson || state?.gained === undefined) return <Redirect to="/lo-trinh" replace />;
  // Đang ở đây thì máy chủ chấm xong và không còn sao nào: quay lại màn Kết quả để thấy vì sao và làm lại.
  if (official.settled && official.stars === 0 && data.progress.lessons[id]?.status !== 'done') return <Redirect to={`/hoc/${id}/ket-qua`} replace state={state} />;
  const { first = false } = state, { gained } = official, { streak } = data.progress, kid = level === 'lop5';
  const toPath = (): void => leaveTo(navigate, '/lo-trinh', { finished: id, first });
  const show = (after: FinishState['after']): void => navigate(`/hoc/${id}/xong`, { replace: true, state: { ...state, after } });
  // Bảng còn nhớ từ trước bài học thì chưa có XP vừa cộng, nên chỉ dùng bảng tải sau khi vào màn này. Chưa tải kịp thì bỏ qua, không bắt chờ.
  // XP của sao chưa chấm xong thì cũng chưa có trong bảng: trừ nó đi là ra một hạng cũ không có thật.
  const climb = !official.waiting && rank.isFetchedAfterMount && rank.data ? climbOf(rank.data.rows, gained) : null, toClimb = (): void => { if (climb) show('climb'); else toPath(); };
  if (state.after === 'streak') return <StreakRoom streak={streak} kid={kid} onward={toClimb} />;
  if (state.after === 'climb') {
    if (climb) return <ClimbRoom climb={climb} kid={kid} onward={toPath} />;
    // Tải lại trang ở đây thì chờ bảng một chút.
    return rank.isFetching ? null : <Redirect to="/lo-trinh" replace state={{ finished: id, first }} />;
  }
  // Bài đầu tiên trong ngày làm chuỗi dài thêm thì xem chuỗi trước.
  const onward = (): void => { if (streak.today && firstStreakToday(username)) show('streak'); else toClimb(); };
  return <FinishRoom picture={lesson.picture} title={lesson.title} kid={kid} gained={gained} first={first} onward={onward} />;
}

function FinishRoom({ picture, title, kid, gained, first, onward }: { picture: string; title: string; kid: boolean; gained: number; first: boolean; onward(): void }) {
  const voice = useVoice(), sound = useMe().data?.settings.sound !== 'off';
  // Máy chủ có thể chấm xong giữa lúc số đang chạy và cho ít hơn.
  const shown = Math.min(gained, useCountUp(gained, sound, stepFor(gained))), [cheer] = useState(() => TEXT.cheers[Math.floor(Math.random() * TEXT.cheers.length)]!), counted = gained > 0 && shown >= gained;
  // Kêu đúng lúc XP chạy xong và câu cổ vũ hiện ra. Tải lại trang thì chưa có cú bấm nào nên im.
  useEffect(() => { if (counted && sound && navigator.userActivation?.hasBeenActive !== false) finishSound(); }, [counted, sound]);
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
