import type { Me } from 'contracts';
import { type ReactNode, useEffect } from 'react';
import { Icon, IconButton, Logo } from 'ui';
import { Link, useLocation, useRoute } from 'wouter';
import { useMe, usePlaygroundLock, useProgress, useSaveSettings, useVoice, useWaiting } from '../data/index.ts';
import { MailButton } from './Mailbox.tsx';
import { TEXT } from './text.ts';
import { warmWalker } from './Walk.tsx';
import './shell.css';

export function ThemeButton() {
  const theme = useMe().data?.settings.theme ?? 'dark', save = useSaveSettings();
  return <IconButton label={theme === 'dark' ? TEXT.toLight : TEXT.toDark} onClick={() => save.mutate({ theme: theme === 'dark' ? 'light' : 'dark' })}><Icon name="theme" /></IconButton>;
}

/** Bục ba bậc của mục Xếp hạng. */
const Podium = () => <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 20V5h6v15M9 11H3v9h18v-6h-6" /></svg>;

/** Đầu robot có hai mắt, của mục Playground. */
const RobotHead = () => <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="8" width="16" height="12" rx="4" /><path d="M12 8V4M9 13.5v1M15 13.5v1" /></svg>;

/** Ổ khóa nhỏ đè lên góc biểu tượng. */
const Padlock = () => <svg className="nav-lock" width={13} height={13} viewBox="0 0 24 24" aria-hidden="true"><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth={3.4} /><rect x="4" y="10" width="16" height="12" rx="3" fill="currentColor" /></svg>;

/** Đám mây gạch chéo: chưa có mạng. */
const Offline = () => <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9.5 6.2A6 6 0 0 1 17.6 11 4 4 0 0 1 20 17.6M16 19H7a4.500 4.500 0 0 1-.9-8.900M4 4l16 16" /></svg>;

function NavLink({ href, icon, label, foldable, within, tour, locked }: { href: string; /** Chưa mở: vẫn bấm vào được để xem còn thiếu gì, có thêm hình ổ khóa. */ locked?: boolean; icon: ReactNode; label: string; foldable?: boolean; /** Các màn con cũng tính là đang ở mục này. */ within?: boolean; /** Tên chỗ này trong phần hướng dẫn học sinh mới. */ tour?: string }) {
  // Bấm lại đúng mục đang mở thì không thêm trang nào vào lịch sử, nếu không phải bấm Quay lại nhiều lần mới ra.
  const [active] = useRoute(within ? `${href}/*?` : href), [here] = useLocation();
  return <Link href={href} replace={here === href} className="nav-link" data-tour={tour} aria-label={label} aria-description={locked ? TEXT.locked : undefined} aria-current={active ? 'page' : undefined}><span className="nav-icon">{icon}{locked && <Padlock />}</span><span className={foldable ? 'wide-only' : undefined}>{label}</span></Link>;
}

/** Ngọn lửa sáng khi hôm nay đã học. Không có trong màn học. */
export function StreakChip() {
  const [here] = useLocation();
  const streak = useProgress()?.streak;
  if (!streak) return null;
  return <Link key={String(streak.today)} href="/" replace={here === '/'} className="streak-chip" data-tour="streak" data-lit={streak.today || undefined} aria-label={TEXT.streak(streak.days)}><Icon name="flame" size={20} />{streak.days}</Link>;
}

/** Chỉ hiện khi có câu trả lời đang kẹt trong máy. Không có trong màn học, vì học vẫn tiếp tục như thường. */
function WaitingChip() {
  const waiting = useWaiting(), note = TEXT.waitingNote(useVoice());
  // Vùng role=status phải có sẵn từ trước thì máy đọc màn hình mới đọc phần hiện thêm.
  return <span role="status" className="waiting">{waiting && <span className="waiting-chip" title={note}><Offline /><span className="wide-only" aria-hidden="true">{TEXT.waiting}</span><span className="sr-only">{note}</span></span>}</span>;
}

export function TopBar({ me }: { me: Me }) {
  const locked = usePlaygroundLock(me.class?.level ?? 'thcs')?.open === false;
  const [here] = useLocation();
  useEffect(warmWalker, []);
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href="/" replace={here === '/'} className="logo" aria-label={TEXT.brandHome}><Logo /><strong className="wide-only">{TEXT.brand}</strong></Link>
        <nav aria-label={TEXT.mainNav}><NavLink href="/" icon={<Icon name="home" size={17} />} label={TEXT.home} /><NavLink href="/lo-trinh" icon={<Icon name="path" size={17} />} label={TEXT.path} tour="path" /><NavLink href="/xep-hang" icon={<Podium />} label={TEXT.rank} tour="rank" /><NavLink href="/playground" icon={<RobotHead />} label={TEXT.playground} within locked={locked} tour="playground" /></nav>
        <div className="topbar-end">
          <WaitingChip />
          <StreakChip />
          {me.class && <span className="class-chip wide-only">{TEXT.className(me.class.name)}</span>}
          <NavLink href="/tai-khoan" icon={<Icon name="account" size={17} />} label={TEXT.account} foldable tour="account" />
          <MailButton />
          <ThemeButton />
        </div>
      </div>
    </header>
  );
}
