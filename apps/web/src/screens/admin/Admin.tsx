/** Khu của quản trị trường: thanh trên riêng và các màn. Học sinh không bao giờ tải phần này. */
import type { Me } from 'contracts';
import { type ReactNode, useEffect, useLayoutEffect } from 'react';
import { Icon } from 'ui';
import { Link, Redirect, Route, Switch, useLocation, useRoute } from 'wouter';
import { useSlips } from '../../data/index.ts';
import { MailButton, ThemeButton } from '../../shell/index.ts';
import { Roster } from './Roster.tsx';
import { Mark } from './marks.tsx';
import { TEXT } from './text.ts';
import './admin.css';

const HOME = '/quan-tri/nhap';

function NavLink({ href, icon, label }: { href: string; icon: ReactNode; label: string }) {
  const [active] = useRoute(href), [here] = useLocation();
  return <Link href={href} replace={here === href} className="ad-link" aria-label={label} aria-current={active ? 'page' : undefined}>{icon}<span>{label}</span></Link>;
}

/** account: màn Tài khoản, do web/app đưa vào vì các màn không biết nhau. */
export function Admin({ me, account }: { me: Me; account: ReactNode }) {
  const slips = useSlips(), [here] = useLocation();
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
          <nav aria-label={TEXT.nav}><NavLink href={HOME} icon={<Mark name="upload" />} label={TEXT.roster} /></nav>
          <div className="ad-bar-end"><span className="ad-school">{me.school.name}</span><NavLink href="/tai-khoan" icon={<Icon name="account" size={18} />} label={TEXT.account} /><MailButton /><ThemeButton /></div>
        </div>
      </header>
      <Switch>
        <Route path={HOME}><Roster me={me} /></Route>
        <Route path="/tai-khoan">{account}</Route>
        <Route><Redirect to={HOME} replace /></Route>
      </Switch>
    </>
  );
}
