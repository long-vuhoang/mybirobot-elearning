/** Dòng của mình trượt từ vị trí cũ lên vị trí mới, khung nhìn lia theo. Tới nơi thì hào quang vàng lấp lánh quanh dòng rồi vụt tắt. */
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { type Climb, rowsAt } from './climb.ts';
import { RowContent } from './RankList.tsx';

/** Để học sinh kịp thấy mình đang ở đâu rồi mới trượt. */
const WAIT_MS = 800;
/** Vượt nhiều bạn thì mỗi bạn nhanh hơn, cả đoạn không quá chừng này. */
const LONGEST_MS = 2600;
/** Những đốm sáng quanh dòng: vị trí ngang, dọc theo phần trăm, và lúc lóe lên. */
const SPARKS = [[4, -14, 0], [22, 112, 0.35], [41, -20, 0.7], [60, 116, 0.15], [79, -16, 0.5], [96, 108, 0.85], [101, 30, 0.3], [-1, 70, 0.6]] as const;

export interface ClimbBoardProps {
  climb: Climb; you: string;
  /** Bớt chuyển động: hiện luôn vị trí mới. */
  still: boolean;
  /** Vừa vượt thêm một bạn, đếm từ 0. */
  onPass(nth: number): void;
  /** Đã tới vị trí mới. row là dòng của mình, để nơi gọi tung pháo giấy từ đó. */
  onArrive(row: Element): void;
}

export function ClimbBoard({ climb, you, still, onPass, onArrive }: ClimbBoardProps) {
  const { from, to } = climb, [at, setAt] = useState(still ? to : from), [won, setWon] = useState(false), mine = useRef<HTMLDivElement>(null), step = Math.max(110, Math.min(450, LONGEST_MS / (from - to)));
  useEffect(() => {
    if (still) return;
    const timer = setTimeout(() => { if (at === to) { setWon(true); onArrive(mine.current!); } else { onPass(from - at); setAt(at - 1); } }, at === from ? WAIT_MS : step);
    return () => clearTimeout(timer);
  }, [at, from, to, step, still, onPass, onArrive]);
  const { me, others } = rowsAt(climb, at), place = (index: number): CSSProperties => ({ '--row': index }) as CSSProperties;
  return (
    <div className="climb" aria-hidden="true" style={{ '--climb-at': at, '--rows': others.length + 1, '--step': `${step}ms` } as CSSProperties}>
      <div className="climb-track">
        {others.map((row, i) => <div key={i} className="rank-row" data-rank={row.rank ?? undefined} style={place(i < at ? i : i + 1)}><RowContent row={row} you={you} /></div>)}
        <div ref={mine} className="rank-row" data-me data-rank={me.rank ?? undefined} style={place(at)}>
          <RowContent row={me} you={you} />
          {won && <span className="climb-halo">{SPARKS.map(([x, y, delay]) => <i key={x} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${delay}s` }} />)}</span>}
        </div>
      </div>
    </div>
  );
}
