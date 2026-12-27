import { useEffect } from 'react';
import { Link, Redirect, Route, Switch } from 'wouter';
import { useMe } from './data/index.tsx';
import { Account } from './routes/Account.tsx';
import { Home } from './routes/Home.tsx';
import { Lesson } from './routes/Lesson.tsx';
import { Login } from './routes/Login.tsx';
import { Path } from './routes/Path.tsx';
import { LoadFailed, Notice, TopBar } from './Shell.tsx';
import { TEXT } from './text.ts';

/** Nhớ nền vừa dùng để tải lại trang không chớp tối rồi mới sáng. Lựa chọn thật nằm trong tài khoản. */
const LAST_THEME = 'mybirobot.nen';
export function applyLastTheme(): void { document.documentElement.dataset['theme'] = localStorage.getItem(LAST_THEME) === 'light' ? 'light' : 'dark'; }

export function App() {
  const { data: me, isError, refetch } = useMe(), settings = me?.settings;
  useEffect(() => {
    if (!settings) return;
    Object.assign(document.documentElement.dataset, { theme: settings.theme, text: settings.textSize, motion: settings.motion });
    localStorage.setItem(LAST_THEME, settings.theme);
  }, [settings]);

  if (isError) return <LoadFailed retry={() => void refetch()} />;
  if (me === undefined) return null;
  if (me === null || !me.class) return <Switch><Route path="/dang-nhap"><Login /></Route><Route><Redirect to="/dang-nhap" replace /></Route></Switch>;
  const { level } = me.class;
  return (
    <Switch>
      <Route path="/hoc/:id">{({ id }) => <Lesson key={id} id={id} level={level} />}</Route>
      <Route path="/dang-nhap"><Redirect to="/" replace /></Route>
      <Route>
        <TopBar me={me} />
        <Switch>
          <Route path="/"><Home me={me} level={level} /></Route>
          <Route path="/lo-trinh"><Path level={level} /></Route>
          <Route path="/tai-khoan"><Account me={me} /></Route>
          <Route><Notice title={TEXT.notFound}><Link href="/" className="button primary">{TEXT.backHome}</Link></Notice></Route>
        </Switch>
      </Route>
    </Switch>
  );
}
