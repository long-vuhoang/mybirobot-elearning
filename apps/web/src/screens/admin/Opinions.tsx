/** Kết quả phiếu ý kiến của một chương. Dưới 5 phiếu thì máy chủ không gửi số nào xuống, màn này chỉ nói lại. */
import type { Opinion, SchoolClass } from 'contracts';
import { useLocation, useSearch } from 'wouter';
import { useOpinions, useSchoolClasses, useSchoolEffect } from '../../data/index.ts';
import { Answers } from './charts.tsx';
import { useViewing } from './group.ts';
import { GroupPicker } from './GroupPicker.tsx';
import { Note } from './Note.tsx';
import { EffectTabs, FewVotes, Loaded, MadeUp } from './parts.tsx';
import { TEXT } from './text.ts';
import { OPINIONS } from './urls.ts';

const T = TEXT.opinions, ASKS = Object.keys(T.asks) as (keyof Opinion)[];
/** Đáp án theo đúng thứ tự các em nhìn thấy. */
const picksOf = (ask: keyof Opinion, counts: Record<string, number>): { id: string; label: string; count: number }[] => Object.entries(T.asks[ask].picks).map(([key, label]) => ({ id: key, label, count: counts[key]! }));

export const Opinions = () => <Loaded from={useSchoolClasses()}>{(classes) => <Page classes={classes} />}</Loaded>;
function Page({ classes }: { classes: readonly SchoolClass[] }) {
  const viewing = useViewing(classes), results = useOpinions(viewing?.group ?? null), effect = useSchoolEffect(viewing?.group ?? null), asked = new URLSearchParams(useSearch()).get('chuong'), [, navigate] = useLocation();
  // Chưa chọn chương thì mở chương sau cùng đã có kết quả. Chưa chương nào đủ phiếu thì mở chương đang có phiếu, để không báo nhầm là chưa ai trả lời.
  const all = results.data ?? [], latest = [...all].reverse(), one = all.find(({ chapterId }) => chapterId === asked) ?? latest.find(({ counts }) => counts) ?? latest.find(({ leftOut }) => leftOut.length) ?? all[0], finished = effect.data?.chapters.find(({ id }) => id === one?.chapterId)?.finished;
  return (
    <main className="ad-main">
      <EffectTabs on="opinions" query={viewing?.query} />
      <div className="ad-top">
        <div><h1>{T.title}</h1>{one?.counts && <p className="muted">{T.about(one.votes, finished)}</p>}</div>
        {viewing && one && <div className="ad-row"><label className="ad-row">{TEXT.effect.chapter}<select value={one.chapterId} onChange={({ target }) => navigate(`${OPINIONS}?${viewing.query}&chuong=${encodeURIComponent(target.value)}`, { replace: true })}>{all.map(({ chapterId, title }, i) => <option key={chapterId} value={chapterId}>{i + 1}. {title}</option>)}</select></label><GroupPicker classes={classes} viewing={viewing} /></div>}
      </div>
      {viewing ? (
        <>
          <MadeUp />
          <Loaded from={results}>{() => one && (one.counts
            ? <><div className="ad-asks">{ASKS.map((ask) => <Answers key={ask} ask={T.asks[ask].ask} votes={one.votes} picks={picksOf(ask, one.counts![ask])} />)}</div><FewVotes leftOut={one.leftOut} /></>
            : one.leftOut.length ? <Note tone="plain" title={T.few}>{T.fewNote}</Note> : <Note tone="plain" title={T.nothing}>{T.nothingNote}</Note>)}</Loaded>
        </>
      ) : <p className="muted">{TEXT.noClass}</p>}
      <p className="muted small">{T.promise}</p>
    </main>
  );
}
