/** Chọn robot, chọn trò, và bảng xếp hạng. */
import type { Me, RobotLook } from 'contracts';
import { useMemo, useState } from 'react';
import { Button } from 'ui';
import { Link, useLocation } from 'wouter';
import { SHOW_DRAFTS, useVoice } from '../../../../apps/web/src/data/index.ts';
import { boardOf, rankOf } from '../classmates.ts';
import { type Game, GAMES, SOON } from '../games.ts';
import { Back, Brush, Cup, Lock } from '../icons.tsx';
import { bestOf } from '../records.ts';
import { TEXT } from '../text.ts';
import { Figure } from './Figure.tsx';

const PICTURES = import.meta.glob<string>('../../pictures/*.webp', { eager: true, query: '?url', import: 'default' });
const pictureOf = (name: string): string => PICTURES[`../../pictures/${name}.webp`]!;
const Soon = () => <span className="pg-soon">{TEXT.soon}</span>;
const withUnit = (value: number, { unit }: Game): string => `${TEXT.number(value, unit)} ${TEXT.unit[unit]}`;
interface Props { me: Me; look: RobotLook }

export function ChooseRobot({ look }: Pick<Props, 'look'>) {
  const [, navigate] = useLocation(), voice = useVoice(), dressing = useMemo(() => () => look, [look]);
  return (
    <main className="pg-page scalable">
      <h1>{TEXT.chooseRobot}</h1>
      <div className="pg-robots">
        <section className="pg-robot"><Figure dressing={dressing} /><div><h2>{TEXT.biped.name}</h2><p>{TEXT.biped.line}</p><div className="pg-row"><Button onClick={() => navigate('/playground/tro-choi')}>{TEXT.biped.play}</Button><Link href="/playground/trang-tri" className="button quiet"><Brush />{TEXT.decorate}</Link></div></div></section>
        <section className="pg-robot" data-soon><img src={pictureOf('arms')} alt="" /><div><h2>{TEXT.arms.name} <Soon /></h2><p>{TEXT.arms.line}</p><p className="muted">{TEXT.arms.wait(voice)}</p></div></section>
      </div>
    </main>
  );
}

export function ChooseGame({ me }: Pick<Props, 'me'>) {
  return (
    <main className="pg-page scalable">
      <div className="pg-head"><Link href="/playground" className="pg-back" aria-label={TEXT.back}><Back /></Link><h1>{TEXT.chooseGame}</h1><Link href="/playground/trang-tri" className="button quiet"><Brush />{TEXT.decorate}</Link>{SHOW_DRAFTS && <Link href={`/playground/xep-hang/${GAMES[0]!.id}`} className="button quiet"><Cup />{TEXT.ranking}</Link>}</div>
      <ul className="pg-games">
        {GAMES.map((game) => { const { name, line } = TEXT.games[game.id], best = bestOf(me.username, game); return (
          <li key={game.id}><Link href={`/playground/choi/${game.id}`} className="pg-game">
            <span className="pg-shot"><img src={pictureOf(game.id)} alt="" /></span><strong>{name}</strong><span className="muted">{line}</span>
            <span className="pg-best">{best === null ? TEXT.notPlayed : <><b>{withUnit(best, game)}</b>{SHOW_DRAFTS && <span><Cup size={16} />{TEXT.rank(rankOf(game, best))}</span>}</>}</span>
          </Link></li>); })}
        {SOON.map((id) => <li key={id}><div className="pg-game" data-soon><span className="pg-shot"><img src={pictureOf(id)} alt="" /><Soon /></span><strong>{TEXT.later[id].name}</strong><span className="muted">{TEXT.later[id].line}</span></div></li>)}
      </ul>
    </main>
  );
}

/** Bảng mẫu của bản dùng thử. Thi đấu còn khóa cho tới khi có hai policy khác nhau. */
export function Board({ me, look, game }: Props & { game: Game }) {
  const voice = useVoice(), best = bestOf(me.username, game), rows = useMemo(() => boardOf(game, { name: me.displayName, value: best, look }), [game, me.displayName, best, look]), [name, setName] = useState<string | null>(null), picked = rows.find((one) => one.name === name) ?? rows.find((one) => !one.me)!;
  return (
    <main className="pg-page scalable">
      <div className="pg-head"><Link href="/playground/tro-choi" className="pg-back" aria-label={TEXT.back}><Back /></Link><h1>{TEXT.board(me.class?.name ?? '')}</h1><span className="pg-sample">{TEXT.sample}</span></div>
      <nav className="pg-tabs" aria-label={TEXT.chooseGame}>{GAMES.map((one) => <Link key={one.id} href={`/playground/xep-hang/${one.id}`} aria-current={one === game ? 'page' : undefined}>{TEXT.games[one.id].name}</Link>)}</nav>
      <div className="pg-board">
        <ol>{rows.map((row) => <li key={row.name}><button type="button" data-me={row.me || undefined} data-rank={row.rank ?? undefined} aria-pressed={row === picked} onClick={() => setName(row.name)}><span className="pg-no">{row.rank ?? '–'}</span><strong>{row.name}{row.me && <small> ({voice.you})</small>}</strong><b>{row.value === null ? TEXT.notPlayed : withUnit(row.value, game)}</b></button></li>)}</ol>
        <section><Figure dressing={picked.dressing} /><div><h2>{TEXT.robotOf(picked.me ? voice.you : picked.name)}</h2>
          {picked.me ? <Link href={`/playground/choi/${game.id}`} className="button primary">{picked.value === null ? TEXT.playNow : TEXT.beat}</Link> : <><Button disabled><Lock />{TEXT.versus}</Button><p className="muted small"><Soon /> {TEXT.versusNote}</p></>}
        </div></section>
      </div>
    </main>
  );
}
