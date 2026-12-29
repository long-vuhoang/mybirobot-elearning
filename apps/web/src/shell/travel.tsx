/** Rời một màn mà không để nó lại trong lịch sử trình duyệt. Đóng một màn rồi bấm Quay lại thì phải về màn trước đó nữa, không mở lại màn vừa đóng. */
import type { MouseEvent } from 'react';
import { Link, type LinkProps, useLocation } from 'wouter';

/** Danh sách trang đã đi qua. Trình duyệt cũ không có thì trả về rỗng, khi đó chỉ mất phần gộp trang trùng. */
interface Trail { entries(): { url: string | null }[]; currentEntry: { index: number } | null }
function pathsBehind(): string[] {
  const trail = (globalThis as { navigation?: Trail }).navigation, at = trail?.currentEntry?.index ?? 0;
  return trail ? trail.entries().slice(0, at).map(({ url }) => (url ? new URL(url).pathname : '')).reverse() : [];
}
/** Màn ngay trước màn này, null khi không biết. */
export const previousPath = (): string | null => pathsBehind()[0] ?? null;

type Navigate = (to: string, options: { replace: true; state?: unknown }) => void;
/** Đang lùi dở: tới nơi thì làm gì. Bấm dồn dập thì những lần sau bỏ qua, nếu không sẽ lùi quá đà. */
let arrive: (() => void) | null = null, giveUp: ReturnType<typeof setTimeout> | undefined;
const GIVE_UP_MS = 1500;
// Đăng ký ngay lúc web mở nên luôn nghe được trước mọi màn. Nhờ vậy không màn nào kịp vẽ, hay hỏi lại, khi chỉ đang lùi ngang qua nó.
if (typeof window !== 'undefined') window.addEventListener('popstate', (event) => {
  if (!arrive) return;
  event.stopImmediatePropagation();
  const go = arrive;
  arrive = null;
  clearTimeout(giveUp);
  go();
}, true);

/** Sang màn to và bỏ màn đang đứng khỏi lịch sử. Ngay bên dưới đã là to thì lùi về đó, không tạo thêm một trang trùng. */
export function leaveTo(navigate: Navigate, to: string, state?: unknown): void {
  if (arrive) return;
  const behind = pathsBehind(), here = location.pathname;
  // Một bài học chiếm hai trang cùng địa chỉ, xem ExitButton.
  let steps = 0;
  while (behind[steps] === here) steps++;
  if (!behind.length && (history.state as { inLesson?: true } | null)?.inLesson) steps = 1;
  if (behind[steps] === to) steps++;
  if (!steps) { navigate(to, { replace: true, state }); return; }
  arrive = () => navigate(to, { replace: true, state });
  giveUp = setTimeout(() => { arrive = null; }, GIVE_UP_MS);
  history.go(-steps);
}

/** Đường dẫn "đi lên": nút X, mũi tên lùi, Về Lộ trình. Bấm giữ Ctrl để mở tab mới vẫn như thường. */
export function UpLink({ href, state, ...rest }: Omit<LinkProps, 'href' | 'to' | 'onClick' | 'asChild'> & { href: string; state?: unknown; className?: string }) {
  const [, navigate] = useLocation();
  const press = (event: MouseEvent): void => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    leaveTo(navigate, href, state);
  };
  return <Link {...(rest as object)} href={href} onClick={press} />;
}
