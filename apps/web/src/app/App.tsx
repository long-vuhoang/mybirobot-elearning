import { lazy, Suspense, useEffect, useLayoutEffect } from 'react';
import { Link, Redirect, Route, Switch, useLocation } from 'wouter';
import { muteSounds } from '../celebrate/index.ts';
import { useMarkSeen, useMe, useVoice } from '../data/index.ts';
import { Account } from '../screens/account/index.ts';
import { Home } from '../screens/home/index.ts';
import { Finish, Lesson, Result } from '../screens/lesson/index.ts';
import { FirstPassword, Login } from '../screens/login/index.ts';
import { Path } from '../screens/path/index.ts';
import { Rank } from '../screens/rank/index.ts';
import { LoadFailed, Notice, TopBar } from '../shell/index.ts';
import { Tour } from '../tour/index.ts';
import { Ask } from './Ask.tsx';
import { Gate } from './Gate.tsx';
import { Invite } from './Invite.tsx';
import { PollBox } from './PollBox.tsx';
import { TEXT } from './text.ts';

/** Tải hỏng thì bỏ qua phần chào, không để học sinh mới đứng trước màn trống. */
function NoWelcome({ onDone }: { onDone(): void }) { useEffect(onDone, [onDone]); return null; }
/** Học sinh không bao giờ cần khu quản trị, nên tải riêng. */
const AdminLost = () => <LoadFailed retry={() => location.reload()} />;
const Admin = lazy(() => import('../screens/admin/index.ts').then(({ Admin: Area }) => ({ default: Area }), () => ({ default: AdminLost })));
const Welcome = lazy(() => import('../welcome/index.ts').then(({ Welcome: Slides }) => ({ default: Slides }), () => ({ default: NoWelcome })));

/** Nhớ nền vừa dùng để tải lại trang không chớp tối rồi mới sáng. Lựa chọn thật nằm trong tài khoản.
 *  Máy trường có thể chặn bộ nhớ trang. Khi đó chỉ mất phần nhớ nền, web vẫn phải mở. */
const LAST_THEME = 'mybirobot.nen';
function lastTheme(): string | null { try { return localStorage.getItem(LAST_THEME); } catch { return null; } }
function rememberTheme(theme: string): void { try { localStorage.setItem(LAST_THEME, theme); } catch { /* Không nhớ được thì lần sau mở bằng nền tối. */ } }
export function applyLastTheme(): void { document.documentElement.dataset.theme = lastTheme() === 'light' ? 'light' : 'dark'; }

export function App() {
  const { data: me, isError, refetch } = useMe(), settings = me?.settings, markSeen = useMarkSeen(), [path, navigate] = useLocation(), voice = useVoice(), still = /^\/(hoc|playground|chao)/.test(path);
  useEffect(() => {
    if (!settings) return;
    Object.assign(document.documentElement.dataset, { theme: settings.theme, text: settings.textSize, motion: settings.motion });
    rememberTheme(settings.theme);
    muteSounds(settings.sound === 'off');
  }, [settings]);

  // Các màn này cao đúng một màn hoặc phải mở ra từ đầu trang. Màn trước đang cuộn dở thì iPhone giữ nguyên chỗ cuộn đó, thanh trên cùng nằm ngoài màn mà không kéo về được.
  // biome-ignore lint/correctness/useExhaustiveDependencies: đổi địa chỉ là về đầu trang
  useLayoutEffect(() => { if (still) window.scrollTo(0, 0); }, [path, still]);

  if (isError) return <LoadFailed retry={() => void refetch()} />;
  if (me === undefined) return null;
  if (me === null || (!me.class && me.role !== 'school_admin')) return <Switch><Route path="/dang-nhap"><Login /></Route><Route><Redirect to="/dang-nhap" replace /></Route></Switch>;
  if (me.mustChangePassword) return <FirstPassword fullName={me.displayName} staff={!me.class} />;
  if (!me.class) return <Suspense fallback={null}><Admin me={me} account={<Account me={me} />} preview={(poll, image, close) => <PollBox poll={poll} image={image} sound={false} kid={false} onSend={close} onLater={close} onNever={close} />} /></Suspense>;
  if (!me.seen.includes('welcome')) return <Suspense fallback={null}><Welcome me={me} onDone={() => markSeen('welcome')} /></Suspense>;
  const { level } = me.class;
  return (
    <Switch>
      <Route path="/hoc/:id">{({ id }) => <Lesson key={id} id={id} level={level} />}</Route>
      <Route path="/hoc/:id/ket-qua">{({ id }) => <Result key={id} id={id} level={level} />}</Route>
      <Route path="/hoc/:id/xong">{({ id }) => <Finish key={id} id={id} level={level} />}</Route>
      <Route path="/playground/*?"><Gate me={me} /></Route>
      <Route path="/chao"><Suspense fallback={null}><Welcome me={me} onDone={() => navigate('/huong-dan', { replace: true })} /></Suspense></Route>
      <Route path="/dang-nhap"><Redirect to="/" replace /></Route>
      <Route>
        <TopBar me={me} />
        <Switch>
          <Route path="/"><Home me={me} level={level} />{!me.seen.includes('tour') && <Tour voice={voice} onDone={() => markSeen('tour')} />}{me.seen.includes('tour') && <><Invite me={me} /><Ask me={me} /></>}</Route>
          {/* Xem lại, từ mục Lời chào trong Tài khoản. */}
          <Route path="/huong-dan"><Home me={me} level={level} /><Tour voice={voice} onDone={() => navigate('/', { replace: true })} /></Route>
          <Route path="/lo-trinh"><Path level={level} /><Invite me={me} /><Ask me={me} /></Route>
          <Route path="/xep-hang"><Rank me={me} /></Route>
          <Route path="/tai-khoan"><Account me={me} /></Route>
          <Route><Notice title={TEXT.notFound}><Link href="/" className="button primary">{TEXT.backHome}</Link></Notice></Route>
        </Switch>
      </Route>
    </Switch>
  );
}
