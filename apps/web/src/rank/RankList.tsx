import type { RankRow } from 'contracts';
import { Icon } from 'ui';
import { TEXT } from './text.ts';
import './rank-list.css';

/** Nội dung một dòng. you: cách gọi học sinh, ghi sau tên của chính mình. */
export function RowContent({ row: { rank, name, xp, me }, you }: { row: RankRow; you: string }) {
  return (
    <>
      <span className="rank-no"><span className="sr-only">{rank === null ? TEXT.noRank : TEXT.rank}</span>{rank ?? <span aria-hidden="true">–</span>}</span>
      <strong>{name}{me && <small> ({you})</small>}</strong>
      <span className="rank-xp">{xp}<Icon name="xp" size={18} /><span className="sr-only"> XP</span></span>
    </>
  );
}

/** Cả lớp, cao xếp trước. Dòng của mình dính lại ở mép màn khi cuộn qua. */
export const RankList = ({ rows, you }: { rows: readonly RankRow[]; you: string }) => (
  <ol className="rank-list" aria-label={TEXT.list}>
    {rows.map((row, i) => <li key={i} className="rank-row" data-me={row.me || undefined} data-rank={row.rank ?? undefined}><RowContent row={row} you={you} /></li>)}
  </ol>
);
