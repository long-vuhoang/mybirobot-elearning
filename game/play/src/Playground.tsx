/** Cổng vào Playground và các đường dẫn bên trong. Lần đầu vào thì tự tay lắp robot, rồi trang trí, rồi mới chơi. */
import type { Me } from 'contracts';
import { useLayoutEffect, useRef, useState } from 'react';
import { Redirect, Route, Switch, useLocation } from 'wouter';
import { muteSounds } from '../../../apps/web/src/celebrate/index.ts';
import { SHOW_DRAFTS, useMarkSeen, usePlaygroundLock, useRobots, useVoice } from '../../../apps/web/src/data/index.ts';
import { BARE } from '../../../apps/web/src/scene3d/index.ts';
import { Robot } from '../../../apps/web/src/screens/robot/index.ts';
import { leaveTo, LoadFailed, previousPath, TopBar, Walk } from '../../../apps/web/src/shell/index.ts';
import { Build } from '../../build/src/index.ts';
import { gameOf } from './games.ts';
import { hasDecorated, markDecorated } from './records.ts';
import { Board, ChooseGame, ChooseRobot } from './screens/Lobby.tsx';
import { Locked } from './screens/Locked.tsx';
import { Play } from './screens/Play.tsx';
import { TEXT } from './text.ts';
import './play.css';

/** Màn Chọn trò. Trang trí mở được từ đây và từ sảnh, đóng lại thì về đúng nơi đã mở. */
const GAMES_PATH = '/playground/tro-choi';
const HOME = <Redirect to="/playground" replace />;
export function Playground({ me }: { me: Me }) {
  const [, navigate] = useLocation(), markSeen = useMarkSeen(), [crossing, setCrossing] = useState(false), room = useRef<HTMLDivElement>(null), voice = useVoice();
  // Tắt âm thanh trong Tài khoản thì cả khu này im, gồm phần lắp robot và trang trí. Rời đi thì trả lại như cũ, vì màn học tự xét lấy.
  const silent = me.settings.sound === 'off';
  useLayoutEffect(() => { muteSounds(silent); return () => muteSounds(false); }, [silent]);
  // Lắp xong robot thì robot tự đi sang xưởng trang trí. Màn mới dựng bên dưới trong lúc robot đi.
  const arrive = (): void => { if (!me.seen.includes('build')) markSeen('build'); navigate('/playground/trang-tri', { replace: true }); };
  return (
    <>
      <div ref={room} className="pg-room" inert={crossing}><Rooms me={me} onBuilt={() => setCrossing(true)} /></div>
      {crossing && <Walk room={room} title={TEXT.crossing} note={TEXT.crossingNote(voice)} cover={320} least={2300} onCovered={arrive} onDone={() => setCrossing(false)} />}
    </>
  );
}

function Rooms({ me, onBuilt }: { me: Me; /** Vừa lắp xong robot. */ onBuilt(): void }) {
  const { data: looks, isError, refetch } = useRobots(), [, navigate] = useLocation(), { username } = me;
  const lock = usePlaygroundLock(me.class!.level);
  if (!lock) return null;
  // Học hết lộ trình mới được vào, kể cả em đã từng chơi trước khi có luật này.
  if (!lock.open) return <Locked me={me} lock={lock} />;
  // Chưa lắp xong thì mọi địa chỉ trong Playground đều ra xưởng lắp ráp.
  if (!me.seen.includes('build')) return <Build me={me} again={false} onDone={onBuilt} onExit={() => leaveTo(navigate, '/')} />;
  if (isError && !looks) return <LoadFailed retry={() => void refetch()} />;
  if (!looks) return null;
  const look = looks.biped ?? BARE, isNew = !looks.biped && !looks.arms && !hasDecorated(username);
  return (
    <Switch>
      <Route path="/playground/trang-tri"><Robot onExit={() => { markDecorated(username); leaveTo(navigate, previousPath() === GAMES_PATH ? GAMES_PATH : '/playground'); }} onPlay={() => { markDecorated(username); leaveTo(navigate, GAMES_PATH); }} /></Route>
      <Route path="/playground/lap-robot"><Build me={me} again onDone={onBuilt} onExit={() => leaveTo(navigate, '/playground')} /></Route>
      <Route path="/playground/choi/:id">{({ id }) => { const game = gameOf(id); return game ? <Play key={id} me={me} game={game} look={look} /> : HOME; }}</Route>
      {isNew && <Route><Redirect to="/playground/trang-tri" replace /></Route>}
      <Route>
        <TopBar me={me} />
        <Switch>
          <Route path="/playground"><ChooseRobot look={look} /></Route>
          <Route path="/playground/tro-choi"><ChooseGame me={me} /></Route>
          <Route path="/playground/xep-hang/:id">{({ id }) => { const game = gameOf(id); return game && SHOW_DRAFTS ? <Board me={me} look={look} game={game} /> : HOME; }}</Route>
          <Route>{HOME}</Route>
        </Switch>
      </Route>
    </Switch>
  );
}
