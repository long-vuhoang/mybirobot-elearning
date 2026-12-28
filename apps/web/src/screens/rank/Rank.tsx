/** Màn Xếp hạng: cả lớp theo XP của tuần. Dòng của học sinh đang xem luôn thấy được khi cuộn. */
import type { Me } from 'contracts';
import { Icon } from 'ui';
import { useRank, useVoice } from '../../data/index.ts';
import { LoadFailed } from '../../shell/index.ts';
import { TEXT } from './text.ts';
import './rank.css';

export function Rank({ me }: { me: Me }) {
  const { data, isError, refetch } = useRank(), voice = useVoice();
  if (isError && !data) return <LoadFailed retry={() => void refetch()} />;
  if (!data) return null;
  const mine = data.rows.find((row) => row.me);
  return (
    <main className="rank scalable">
      <h1>{TEXT.title(me.class?.name ?? '')}</h1>
      <p className="muted">{TEXT.note}</p>
      {mine?.xp === 0 && <p className="rank-hint">{TEXT.noXp(voice)}</p>}
      <ol className="rank-list" aria-label={TEXT.list}>
        {data.rows.map(({ rank, name, xp, me: isMe }, i) => (
          <li key={i} data-me={isMe || undefined} data-rank={rank ?? undefined}>
            <span className="rank-no"><span className="sr-only">{rank === null ? TEXT.noRank : TEXT.rank}</span>{rank ?? <span aria-hidden="true">–</span>}</span>
            <strong>{name}{isMe && <small> ({voice.you})</small>}</strong>
            <span className="rank-xp">{xp}<Icon name="xp" size={18} /><span className="sr-only"> XP</span></span>
          </li>
        ))}
      </ol>
    </main>
  );
}
