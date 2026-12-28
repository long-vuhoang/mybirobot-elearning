import type { Me } from 'contracts';
import type { ReactNode } from 'react';
import { Icon, IconButton, Logo } from 'ui';
import { Link, useRoute } from 'wouter';
import { useMe, useProgress, useSaveSettings } from '../data/index.ts';
import { TEXT } from './text.ts';
import './shell.css';

export function ThemeButton() {
  const theme = useMe().data?.settings.theme ?? 'dark', save = useSaveSettings();
  return <IconButton label={theme === 'dark' ? TEXT.toLight : TEXT.toDark} onClick={() => save.mutate({ theme: theme === 'dark' ? 'light' : 'dark' })}><Icon name="theme" /></IconButton>;
}

/** Bục ba bậc của mục Xếp hạng. */
const Podium = () => <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 20V5h6v15M9 11H3v9h18v-6h-6" /></svg>;

function NavLink({ href, icon, label, foldable }: { href: string; icon: ReactNode; label: string; foldable?: boolean }) {
  const [active] = useRoute(href);
  return <Link href={href} className="nav-link" aria-label={label} aria-current={active ? 'page' : undefined}>{icon}<span className={foldable ? 'wide-only' : undefined}>{label}</span></Link>;
}

/** Ngọn lửa sáng khi hôm nay đã học. Không có trong màn học. */
export function StreakChip() {
  const streak = useProgress()?.streak;
  if (!streak) return null;
  return <Link key={String(streak.today)} href="/" className="streak-chip" data-lit={streak.today || undefined} aria-label={TEXT.streak(streak.days)}><Icon name="flame" size={20} />{streak.days}</Link>;
}

export function TopBar({ me }: { me: Me }) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href="/" className="logo" aria-label={TEXT.brandHome}><Logo /><strong className="wide-only">{TEXT.brand}</strong></Link>
        <nav aria-label={TEXT.mainNav}><NavLink href="/" icon={<Icon name="home" size={17} />} label={TEXT.home} /><NavLink href="/lo-trinh" icon={<Icon name="path" size={17} />} label={TEXT.path} /><NavLink href="/xep-hang" icon={<Podium />} label={TEXT.rank} /></nav>
        <div className="topbar-end">
          <StreakChip />
          {me.class && <span className="class-chip wide-only">{TEXT.className(me.class.name)}</span>}
          <NavLink href="/tai-khoan" icon={<Icon name="account" size={17} />} label={TEXT.account} foldable />
          <ThemeButton />
        </div>
      </div>
    </header>
  );
}
