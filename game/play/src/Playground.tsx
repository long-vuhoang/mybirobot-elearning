/** Cổng vào Playground và các đường dẫn bên trong. Lần đầu vào thì qua màn trang trí robot trước. */
import type { Me } from 'contracts';
import { Redirect, Route, Switch, useLocation } from 'wouter';
import { SHOW_DRAFTS, useRobots } from '../../../apps/web/src/data/index.ts';
import { BARE } from '../../../apps/web/src/scene3d/index.ts';
import { Robot } from '../../../apps/web/src/screens/robot/index.ts';
import { LoadFailed, TopBar } from '../../../apps/web/src/shell/index.ts';
import { gameOf } from './games.ts';
import { hasDecorated, markDecorated } from './records.ts';
import { Board, ChooseGame, ChooseRobot } from './screens/Lobby.tsx';
import { Play } from './screens/Play.tsx';
import './play.css';

const HOME = <Redirect to="/playground" replace />;
export function Playground({ me }: { me: Me }) {
  const { data: looks, isError, refetch } = useRobots(), [, navigate] = useLocation(), { username } = me;
  if (isError && !looks) return <LoadFailed retry={() => void refetch()} />;
  if (!looks) return null;
  const look = looks.biped ?? BARE, isNew = !looks.biped && !looks.arms && !hasDecorated(username);
  return (
    <Switch>
      <Route path="/playground/trang-tri"><Robot onExit={() => { markDecorated(username); navigate('/playground'); }} /></Route>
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
