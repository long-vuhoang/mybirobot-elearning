/** Màn chơi: sân chiếm hết màn, bảng và nút nổi lên trên. Luật nằm ở rules, ở đây chỉ vẽ và chuyển cú bấm. */
import type { Me, RobotLook } from 'contracts';
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button, Icon, Slider } from 'ui';
import { Link } from 'wouter';
import { FullScreenButton, MailButton, UpLink } from '../../../../apps/web/src/shell/index.ts';
import { confetti } from '../../../../apps/web/src/celebrate/index.ts';
import { SHOW_DRAFTS, useVoice } from '../../../../apps/web/src/data/index.ts';
import { rankOf } from '../classmates.ts';
import type { Game } from '../games.ts';
import { Cup, Lock } from '../icons.tsx';
import { bestOf } from '../records.ts';
import { GATES, isTuned, type Live, type Pace, PACES, rangeOf, TRIES, type TunedId } from '../rules/index.ts';
import { REST, type Stick } from '../../../build/src/pad/index.ts';
import { type Drive, FREE, type Held, KEYS, steer } from '../steering.ts';
import { riskOf, TEXT } from '../text.ts';
import { type MatchView, useMatch } from '../useMatch.ts';
import { Pad, PadHint, useTouch } from './Pad.tsx';

/** Kim lực đi từ yếu tới mạnh trong chừng này rồi quay lại. */
const SWEEP_MS = 1500;
const WALKS: readonly Held[] = ['left', 'right', 'gas', 'back', 'sideLeft', 'sideRight'];
/** Trò nào có những nút lái nào. Leo dốc thì robot tự giữ hướng, chỉ cần chân ga. */
const DRIVES: Partial<Record<Game['id'], readonly Held[]>> = { race: WALKS, terrain: WALKS, ball: WALKS, skate: ['left', 'right'], slope: ['gas'] };

/** Bấm xuống là nhảy ngay, không chờ nhả tay. Bàn phím thì trình duyệt báo bằng click có detail bằng 0. */
const Press = ({ disabled, onPress, children }: { disabled: boolean; onPress(): void; children: ReactNode }) => <button type="button" className="pg-key" data-big disabled={disabled} onPointerDown={onPress} onClick={({ detail }) => { if (!detail) onPress(); }}>{children}</button>;

export function Play({ me, game, look }: { me: Me; game: Game; look: RobotLook }) {
  const { id, unit } = game, text = TEXT.games[id], voice = useVoice(), box = useRef<HTMLDivElement>(null), card = useRef<HTMLElement>(null), reading = useRef<HTMLElement>(null), needle = useRef<HTMLElement>(null), power = useRef(0), held = useRef({ ...FREE }), sticks = useRef<{ left: Stick; right: Stick }>({ left: REST, right: REST }), sent = useRef<Drive>({ turn: 0, gas: false, ahead: 0, side: 0 }), touch = useTouch();
  const [down, setDown] = useState(FREE);
  const [pace, setPace] = useState<Pace>('calm');
  const onLive = useCallback(({ value, speed }: Live): void => { if (reading.current) reading.current.textContent = TEXT.number(value, unit); if (DRIVES[id]?.includes('gas') && needle.current) needle.current.style.left = `${100 * speed}%`; }, [id, unit]);
  const match = useMatch(game, me.username, look, TEXT.finish, box, onLive), { stage, move, leaveRoom, busy } = match;
  // Trò có thanh trượt thì trước mỗi lượt chọn độ khó, vào lượt rồi mới lái.
  const tuned = isTuned(id) ? id : null, drives = tuned && !busy ? undefined : DRIVES[id];

  const drive = (): void => {
    const next = steer(held.current, sticks.current.left, sticks.current.right), { turn, gas, ahead, side } = next, last = sent.current;
    if (turn !== last.turn) move({ act: 'steer', turn });
    if (gas !== last.gas) move({ act: 'gas', on: gas });
    if (ahead !== last.ahead || side !== last.side) move({ act: 'walk', ahead, side });
    sent.current = next;
  };
  const hold = (key: Held, on: boolean): void => { if (held.current[key] === on) return; held.current[key] = on; setDown({ ...held.current }); drive(); };
  const tilt = (hand: 'left' | 'right', to: Stick): void => { sticks.current[hand] = to; drive(); };
  const jump = (): void => move(id === 'hop' ? { act: 'jump', power: power.current } : { act: 'leap' });
  const start = (): void => match.start(pace);
  // Phím bấm dùng cho cả trang, nên phải đọc được trạng thái mới nhất.
  const latest = useRef({ stage, tuned, drives, hold, tilt, jump, start, again: match.again });
  latest.current = { stage, tuned, drives, hold, tilt, jump, start, again: match.again };
  useEffect(() => {
    const press = (event: KeyboardEvent, on: boolean): void => {
      const now = latest.current, space = event.code === 'Space', key = KEYS[event.code];
      if (now.stage === 'play') {
        // Vừa bấm Leo! bằng phím cách mà còn giữ thì chưa phải là đạp ga, phải bấm lại.
        if (key && now.drives?.includes(key)) { event.preventDefault(); if (!(space && event.repeat && now.tuned)) now.hold(key, on); }
        else if (space) { event.preventDefault(); if (on && !event.repeat && !now.drives) now.jump(); }
        return;
      }
      // Đang đứng ở một nút hay đường dẫn thì phím cách là của nút đó.
      if (space && on && !event.repeat && !(event.target as Element).closest('a, button, input')) { if (now.stage === 'intro') { event.preventDefault(); now.start(); } if (now.stage === 'result') { event.preventDefault(); now.again(); } }
    };
    const down = (event: KeyboardEvent): void => press(event, true), up = (event: KeyboardEvent): void => press(event, false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);
  // Hết ván hay chuyển cửa sổ giữa lúc đang giữ phím thì không bao giờ nhận được lúc nhả.
  // Layout effect: nhả ngay cùng lúc màn đổi. Muộn hơn một nhịp thì trên máy chậm sẽ nhả mất phím vừa bấm.
  useLayoutEffect(() => {
    const letGo = (): void => { for (const key of Object.keys(FREE) as Held[]) latest.current.hold(key, false); latest.current.tilt('left', REST); latest.current.tilt('right', REST); };
    if (stage !== 'play' || !busy) letGo();
    window.addEventListener('blur', letGo);
    return () => window.removeEventListener('blur', letGo);
  }, [stage, busy]);
  // Kim lực đi tới đi lui, bấm lúc nào thì lấy lực lúc đó.
  useEffect(() => {
    if (id !== 'hop' || stage !== 'play' || busy) return;
    const from = performance.now();
    let frame = requestAnimationFrame(function sweep(now) { const at = Math.max(0, ((now - from) / SWEEP_MS) % 2); power.current = at < 1 ? at : 2 - at; if (needle.current) needle.current.style.left = `${100 * power.current}%`; frame = requestAnimationFrame(sweep); });
    return () => cancelAnimationFrame(frame);
  }, [id, stage, busy]);
  // Bảng nổi hiện ra thì con trỏ bàn phím vào bảng, và sân dời sang bên cho robot khỏi bị che.
  useEffect(() => {
    const now = stage === 'intro' || stage === 'result' ? card.current : null;
    now?.focus({ preventScroll: true });
    const fit = (): void => { const narrow = matchMedia('(max-width: 760px)').matches; leaveRoom(now && !narrow ? now.offsetWidth + 28 : 0, now && narrow ? now.offsetHeight + 16 : 0); };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [stage, leaveRoom]);
  const kept = match.outcome?.kept;
  useEffect(() => { if (card.current && (kept === 'first' || kept === 'record')) confetti(card.current); }, [kept]);

  return (
    <main className="pg-play" data-stage={stage} data-game={id}>
      <div ref={box} className="pg-canvas" role="img" aria-label={TEXT.stage(text.name)} />
      <header><UpLink href="/playground/tro-choi" className="pg-round" aria-label={TEXT.exit}><Icon name="close" size={22} /></UpLink><h1>{text.name}</h1>
        {(stage === 'play' || stage === 'count') && <div className="pg-hud">
          {(id === 'hop' || tuned) && <span className="pg-tries" role="img" aria-label={TEXT.tries(match.tries.length)}>{Array.from({ length: TRIES }, (_, i) => { const one = match.tries[i]; return <i key={i} data-now={i === match.tries.length || undefined} data-fell={(one && !one.value) || undefined}>{!one ? i + 1 : one.fell ? TEXT.fell : one.value ? TEXT.number(one.value, unit).replace(',0', '') : TEXT.late}</i>; })}</span>}
          {id === 'skate' && <span className="pg-gates" role="img" aria-label={TEXT.gates(match.gates.filter(Boolean).length, GATES.length)}>{GATES.map((_, i) => <i key={i} data-hit={match.gates[i]} />)}</span>}
          {!tuned && <span className="pg-now"><b ref={reading}>{TEXT.number(0, unit)}</b> {TEXT.unit[unit]}</span>}
        </div>}
        <FullScreenButton swipes className="pg-round" /><MailButton />
      </header>
      {stage === 'loading' && <p className="pg-wait" role="status" data-loading>{TEXT.loading}</p>}
      {stage === 'broken' && <section className="pg-card scalable" role="alert"><h2>{TEXT.broken}</h2><p>{TEXT.brokenNote(match.cause)}</p>{match.cause && <small className="muted">{TEXT.cause(match.cause)}</small>}<Button onClick={() => location.reload()}>{TEXT.retry}</Button></section>}
      {stage === 'noWebgl' && <section className="pg-card scalable" role="alert"><h2>{TEXT.noWebgl}</h2><p>{TEXT.noWebglNote}</p></section>}
      {stage === 'intro' && <section ref={card} tabIndex={-1} className="pg-card" aria-label={text.name}><div className="scalable">
        <h2>{text.line}</h2><p>{text.how(voice)}</p>
        <PadHint drives={DRIVES[id]} touch={touch} jumps={id === 'hop' || tuned !== null} />
        <div className="pg-policy"><span>{TEXT.policy}</span><b>{TEXT.ready(text.policy)}</b><button type="button" disabled><Lock />{TEXT.own(voice)}</button></div>
        {id === 'skate' && <div className="pg-paces" role="group" aria-label={TEXT.pace}>{(Object.keys(PACES) as Pace[]).map((one) => <button key={one} type="button" aria-pressed={pace === one} onClick={() => setPace(one)}>{TEXT.paces[one]}</button>)}</div>}
        <Button onClick={start}>{TEXT.start}</Button>
      </div></section>}
      {stage === 'count' && <div className="pg-count" role="status" key={match.count}>{match.count}</div>}
      {stage === 'play' && <div className="pg-count" data-go aria-hidden="true">{text.go}</div>}
      {stage === 'play' && <footer>
        {drives?.includes('gas') && <div className="pg-meter" aria-hidden="true"><i ref={needle} /></div>}
        {drives && <Pad drives={drives} touch={touch} down={down} onHold={hold} onLeft={(to) => tilt('left', to)} onRight={(to) => tilt('right', to)} />}
        {id === 'hop' && <div className="pg-panel"><div className="pg-meter" aria-hidden="true"><i ref={needle} /></div><Press disabled={busy} onPress={jump}>{TEXT.jump}</Press></div>}
        {tuned && (id === 'gap' || !busy) && <Tuner id={tuned} match={match} unit={TEXT.unit[unit]} onGo={jump} />}
      </footer>}
      {stage === 'result' && match.outcome && <section ref={card} tabIndex={-1} className="pg-card" data-result aria-label={TEXT.result}><div className="scalable"><Outcome me={me} game={game} match={match} />
        <Button onClick={match.again}>{TEXT.again}</Button><div className="pg-row">{SHOW_DRAFTS && <Link href={`/playground/xep-hang/${id}`} replace className="button quiet">{TEXT.ranking}</Link>}<UpLink href="/playground/tro-choi" className="button quiet">{TEXT.other}</UpLink></div>
      </div></section>}
    </main>
  );
}

/** Chọn độ khó cho lượt sắp tới. */
function Tuner({ id, match: { setting, busy, tune }, unit, onGo }: { id: TunedId; match: MatchView; unit: string; onGo(): void }) {
  const { least, most } = rangeOf(id), risk = riskOf(setting, rangeOf(id)), { label, act } = TEXT.tuned[id];
  return (
    <div className="pg-panel" data-risk={risk}>
      <div className="pg-gap"><span>{label} <b>{setting} {unit}</b></span><em>{TEXT.risk[risk]}</em><Slider label={label} valueText={`${setting} ${unit}, ${TEXT.risk[risk]}`} value={setting} min={least} max={most} step={1} disabled={busy} onChange={tune} /></div>
      <Press disabled={busy} onPress={onGo}>{act}</Press>
    </div>
  );
}

function Outcome({ me, game, match: { outcome, gates } }: { me: Me; game: Game; match: MatchView }) {
  const { value, why, kept } = outcome!, best = bestOf(me.username, game), hits = gates.filter(Boolean).length, unit = TEXT.unit[game.unit];
  if (value === null) { const { title, tip } = TEXT.lost[why === 'finish' ? 'fell' : why]; return <><h2>{title}</h2><p>{tip ?? TEXT.games[game.id].tip}</p></>; }
  return (
    <>
      <h2 className="pg-goal">{kept === 'first' ? TEXT.first : kept === 'record' ? TEXT.record : TEXT.result}</h2>
      <p className="pg-score">{TEXT.number(value, game.unit)} <small>{unit}</small></p>
      {game.id === 'skate' && <p>{TEXT.gates(hits, GATES.length)}{TEXT.added(GATES.length - hits)}</p>}
      {best !== null && (SHOW_DRAFTS || kept === 'same') && <p className="pg-place"><Cup />{[SHOW_DRAFTS && TEXT.rank(rankOf(game, best)), kept === 'same' && TEXT.best(`${TEXT.number(best, game.unit)} ${unit}`)].filter(Boolean).join(', ')}</p>}
    </>
  );
}
