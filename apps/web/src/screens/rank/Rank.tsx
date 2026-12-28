/** Màn Xếp hạng: cả lớp theo XP của tuần. */
import type { Me } from 'contracts';
import { useRank, useVoice } from '../../data/index.ts';
import { RankList } from '../../rank/index.ts';
import { LoadFailed } from '../../shell/index.ts';
import { TEXT } from './text.ts';
import './rank.css';

export function Rank({ me }: { me: Me }) {
  const { data, isError, refetch } = useRank(), voice = useVoice();
  if (isError && !data) return <LoadFailed retry={() => void refetch()} />;
  if (!data) return null;
  return (
    <main className="rank scalable">
      <h1>{TEXT.title(me.class?.name ?? '')}</h1>
      <p className="muted">{TEXT.note}</p>
      {data.rows.find((row) => row.me)?.xp === 0 && <p className="rank-hint">{TEXT.noXp(voice)}</p>}
      <RankList rows={data.rows} you={voice.you} />
    </main>
  );
}
