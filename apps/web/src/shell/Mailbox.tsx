/** Hòm thư góp ý của từng màn, nằm cạnh nút đổi nền. Tự ghi đang ở màn nào nên người gửi chỉ phải viết điều muốn nói. Chỉ có ở bản dùng thử. */
import type { Feedback } from 'contracts';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Button, Icon, IconButton } from 'ui';
import { HAS_MAILBOX, sendFeedback, useVoice } from '../data/index.ts';
import { TEXT } from './text.ts';
import { FullScreenButton } from './FullScreen.tsx';
import { ThemeButton } from './TopBar.tsx';
import './mailbox.css';

const Envelope = () => <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7.500 8 6 8-6" /></svg>;
const MOST = 2000;
/** Người thử gửi nhiều lần liền, nên nhớ lựa chọn lần trước cho tới khi tải lại trang. */
let lastRole: Feedback['role'] = 'student';
const textOf = (what: string): string => document.querySelector(what)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
/** Đang ở đâu, đọc từ địa chỉ và từ chính những gì đang hiện trên màn. Phải gọi trước khi hộp thư mở ra. */
function whereNow(): Pick<Feedback, 'screen' | 'detail' | 'address' | 'device'> {
  const { pathname } = location, known = Object.entries(TEXT.screens).find(([path]) => new RegExp(`^${path}$`).test(pathname));
  return {
    screen: known?.[1] ?? pathname,
    detail: [textOf('[aria-current="step"]'), textOf('dialog[open] h2') || textOf('h1')].filter(Boolean).join(', ').slice(0, 200),
    address: pathname.slice(0, 200), device: `${innerWidth}x${innerHeight}, ${navigator.userAgent}`.slice(0, 300),
  };
}

/** corner: màn không có thanh trên thì nút tự neo ở góc phải. */
export function MailButton({ corner }: { corner?: boolean }) {
  const [where, setWhere] = useState<ReturnType<typeof whereNow> | null>(null), opener = useRef<HTMLButtonElement>(null);
  if (!HAS_MAILBOX) return null;
  return (
    <>
      <IconButton className="mail-button" data-mail data-corner={corner || undefined} label={TEXT.mail.open} aria-haspopup="dialog" onClick={({ currentTarget }) => { opener.current = currentTarget; setWhere(whereNow()); }}><Envelope /></IconButton>
      {where && <Letter where={where} onClose={() => { setWhere(null); /* Hộp còn mở thì trình duyệt không cho con trỏ ra ngoài, nên chờ nó đi hẳn. */ setTimeout(() => opener.current?.focus()); }} />}
    </>
  );
}
/** Hai nút đi cùng nhau ở góc phải của mọi màn không có thanh trên. */
export const CornerTools = () => <div className="corner-tools"><FullScreenButton swipes /><MailButton /><ThemeButton /></div>;

function Letter({ where, onClose }: { where: ReturnType<typeof whereNow>; onClose(): void }) {
  const say = TEXT.mail, voice = useVoice(), box = useRef<HTMLDialogElement>(null), id = useId();
  const [kind, setKind] = useState<Feedback['kind']>('bug'), [role, setRole] = useState(lastRole), [text, setText] = useState(''), [state, setState] = useState<'writing' | 'sending' | 'failed' | 'sent'>('writing');
  useLayoutEffect(() => { box.current?.showModal(); }, []);
  const send = async (): Promise<void> => { setState('sending'); setState(await sendFeedback({ kind, role, text: text.trim(), ...where }) ? 'sent' : 'failed'); };
  const choose = <Name extends string>(label: string, names: Record<Name, string>, now: Name, pick: (name: Name) => void) => (
    <div className="mail-chips" role="group" aria-label={label}>{(Object.entries(names) as [Name, string][]).map(([name, title]) => <button key={name} type="button" aria-pressed={now === name} onClick={() => pick(name)}>{title}</button>)}</div>
  );
  return (
    // Gõ chữ ở đây không được lái robot hay sang slide ở phía sau. Bấm phím Esc hoặc bấm ra ngoài là đóng.
    <dialog ref={box} className="mail" aria-labelledby={`${id}-title`} onClose={onClose} onKeyDown={(event) => event.stopPropagation()} onKeyUp={(event) => event.stopPropagation()} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="mail-inner scalable">
        <header><h2 id={`${id}-title`}>{state === 'sent' ? say.sent : say.title}</h2><IconButton label={say.close} onClick={onClose}><Icon name="close" size={20} /></IconButton></header>
        {state === 'sent' ? <><p role="status">{say.thanks(voice)}</p><Button autoFocus onClick={onClose}>{say.done}</Button></> : (
          <form onSubmit={(event) => { event.preventDefault(); void send(); }}>
            <p className="muted small">{say.about}: <strong>{where.screen}</strong></p>
            {choose(say.kind, say.kinds, kind, setKind)}
            <textarea autoFocus rows={5} maxLength={MOST} aria-label={say.text} placeholder={say.hints[kind]} value={text} onChange={({ target }) => setText(target.value)} />
            {choose(say.role, say.roles, role, (one) => { lastRole = one; setRole(one); })}
            <p className="muted small">{say.privacy}</p>
            {state === 'failed' && <p className="form-error" role="alert">{say.failed}</p>}
            <Button type="submit" disabled={!text.trim() || state === 'sending'}>{state === 'sending' ? say.sending : say.send}</Button>
          </form>
        )}
      </div>
    </dialog>
  );
}
