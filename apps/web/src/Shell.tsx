import type { Me } from 'contracts';
import type { ReactNode } from 'react';
import { Button, Icon, IconButton, Logo } from 'ui';
import { Link, useRoute } from 'wouter';
import { useMe, useProgress, useSaveSettings } from './data/index.tsx';
import { TEXT } from './text.ts';

export function ThemeButton() {
  const theme = useMe().data?.settings.theme ?? 'dark', save = useSaveSettings();
  return <IconButton label={theme === 'dark' ? TEXT.toLight : TEXT.toDark} onClick={() => save.mutate({ theme: theme === 'dark' ? 'light' : 'dark' })}><Icon name="theme" /></IconButton>;
}

function NavLink({ href, icon, label, foldable }: { href: string; icon: 'home' | 'path' | 'account'; label: string; foldable?: boolean }) {
  const [active] = useRoute(href);
  return <Link href={href} className="nav-link" aria-label={label} aria-current={active ? 'page' : undefined}><Icon name={icon} size={17} /><span className={foldable ? 'wide-only' : undefined}>{label}</span></Link>;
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
        <nav aria-label={TEXT.mainNav}><NavLink href="/" icon="home" label={TEXT.home} /><NavLink href="/lo-trinh" icon="path" label={TEXT.path} /></nav>
        <div className="topbar-end">
          <StreakChip />
          {me.class && <span className="class-chip wide-only">{TEXT.className(me.class.name)}</span>}
          <NavLink href="/tai-khoan" icon="account" label={TEXT.account} foldable />
          <ThemeButton />
        </div>
      </div>
    </header>
  );
}

/** Màn báo tin ngắn, ghép từ thành phần có sẵn: không tải được, không tìm thấy, chưa mở. */
export function Notice({ title, note, children }: { title: string; note?: string; children?: ReactNode }) {
  return <main className="notice"><h1>{title}</h1>{note && <p className="muted">{note}</p>}{children}</main>;
}
export const LoadFailed = ({ retry }: { retry(): void }) => <Notice title={TEXT.loadFailed} note={TEXT.loadFailedNote}><Button onClick={retry}>{TEXT.tryAgain}</Button></Notice>;
