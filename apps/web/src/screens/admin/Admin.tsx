/** Khu của quản trị trường: thanh trên riêng và các màn. Học sinh không bao giờ tải phần này. */
import type { Me } from 'contracts';
import { type ReactNode, useEffect, useLayoutEffect } from 'react';
import { Icon } from 'ui';
import { Link, Redirect, Route, Switch, useLocation } from 'wouter';
import { useAnySlips } from '../../data/index.ts';
import { MailButton, ThemeButton } from '../../shell/index.ts';
import { Audit } from './Audit.tsx';
import { Classes } from './Classes.tsx';
import { ClassLearning } from './ClassLearning.tsx';
import { ClassRoom } from './ClassRoom.tsx';
import { Effect } from './Effect.tsx';
import { Mark } from './marks.tsx';
import { Opinions } from './Opinions.tsx';
import { Overview } from './Overview.tsx';
import { PollEditor, type Preview } from './PollEditor.tsx';
import { PollRoom, Polls } from './Polls.tsx';
import { Roster } from './Roster.tsx';
import { Student } from './Student.tsx';
import { StudentLearning } from './StudentLearning.tsx';
import { TEXT } from './text.ts';
import { AUDIT, CLASSES, EFFECT, HOME, NEW_POLL, OPINIONS, POLLS, ROSTER, STUDENTS } from './urls.ts';
import './admin.css';

/** within: các màn con cũng tính là đang ở mục này. */
function NavLink({ href, within = [], icon, label }: { href: string; within?: string[]; icon: ReactNode; label: string }) {
  const [here] = useLocation(), active = here === href || within.some((path) => here === path || here.startsWith(`${path}/`));
  return <Link href={href} replace={here === href} className="ad-link" aria-label={label} aria-current={active ? 'page' : undefined}>{icon}<span>{label}</span></Link>;
}

/** account: màn Tài khoản. preview: hộp mời như học sinh thấy. Cả hai do web/app đưa vào vì các màn không biết nhau. */
export function Admin({ me, account, preview }: { me: Me; account: ReactNode; preview: Preview }) {
  const slips = useAnySlips(), [here] = useLocation();
  // Sang mục khác, hay vừa có phiếu, thì xem từ đầu trang. Giữ chỗ cuộn cũ thì trên điện thoại không thấy nút In.
  // biome-ignore lint/correctness/useExhaustiveDependencies: đổi màn là về đầu trang
  useLayoutEffect(() => { scrollTo(0, 0); }, [here, slips]);
  useEffect(() => {
    if (!slips) return;
    // Mật khẩu trên phiếu không xem lại được. Trình duyệt tự hỏi bằng câu của nó.
    const ask = (event: BeforeUnloadEvent): void => event.preventDefault();
    addEventListener('beforeunload', ask);
    return () => removeEventListener('beforeunload', ask);
  }, [slips]);
  return (
    <>
      <header className="ad-bar">
        <div>
          <Link href={HOME} className="site-name">{TEXT.brand}</Link>
          <nav aria-label={TEXT.nav}><NavLink href={HOME} icon={<Icon name="home" size={18} />} label={TEXT.overview} /><NavLink href={ROSTER} icon={<Mark name="upload" />} label={TEXT.roster} /><NavLink href={CLASSES} within={[CLASSES, STUDENTS]} icon={<Mark name="people" />} label={TEXT.classes} /><NavLink href={EFFECT} within={[EFFECT, POLLS]} icon={<Mark name="chart" />} label={TEXT.effect.nav} /><NavLink href={AUDIT} icon={<Mark name="log" />} label={TEXT.audit.title} /></nav>
          <div className="ad-bar-end"><span className="ad-school">{me.school.name}</span><NavLink href="/tai-khoan" icon={<Icon name="account" size={18} />} label={TEXT.account} /><MailButton /><ThemeButton /></div>
        </div>
      </header>
      <Switch>
        <Route path={HOME}><Overview /></Route>
        <Route path={AUDIT}><Audit /></Route>
        <Route path={EFFECT}><Effect /></Route>
        <Route path={OPINIONS}><Opinions /></Route>
        <Route path={POLLS}><Polls /></Route>
        <Route path={NEW_POLL}><PollEditor id={null} preview={preview} /></Route>
        <Route path={`${POLLS}/:id`}>{({ id }) => <PollRoom key={id} id={decodeURIComponent(id!)} />}</Route>
        <Route path={`${POLLS}/:id/sua`}>{({ id }) => <PollEditor key={id} id={decodeURIComponent(id!)} preview={preview} />}</Route>
        <Route path={ROSTER}><Roster me={me} /></Route>
        <Route path={CLASSES}><Classes /></Route>
        <Route path={`${CLASSES}/:id`}>{({ id }) => <ClassRoom key={id} me={me} id={decodeURIComponent(id!)} />}</Route>
        <Route path={`${STUDENTS}/:id`}>{({ id }) => <Student key={id} me={me} id={decodeURIComponent(id!)} />}</Route>
        <Route path={`${CLASSES}/:id/hoc-tap`}>{({ id }) => <ClassLearning key={id} id={decodeURIComponent(id!)} />}</Route>
        <Route path={`${STUDENTS}/:id/hoc-tap`}>{({ id }) => <StudentLearning key={id} id={decodeURIComponent(id!)} />}</Route>
        <Route path="/tai-khoan">{account}</Route>
        <Route><Redirect to={HOME} replace /></Route>
      </Switch>
    </>
  );
}
