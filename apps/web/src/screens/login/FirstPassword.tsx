/** Lần đăng nhập đầu: đổi mật khẩu nhà trường phát rồi mới vào học. Đứng trước mọi màn khác, nên đổi xong thì địa chỉ đang mở hiện ra luôn. */
import { type FormEvent, useState } from 'react';
import { Button, Field } from 'ui';
import { shortName, useFirstPassword, useLogout, useVoice } from '../../data/index.ts';
import { pictureUrl } from '../../pictures/index.ts';
import { TEXT } from './text.ts';
import './login.css';

const LEAST = 8;

export function FirstPassword({ fullName, staff = false }: { fullName: string; /** Quản trị trường, không phải học sinh. */ staff?: boolean }) {
  const { needsCurrent, change } = useFirstPassword(), logout = useLogout(), voice = useVoice();
  const [form, setForm] = useState({ current: '', next: '', again: '' }), [mismatch, setMismatch] = useState(false);
  const bind = (key: keyof typeof form) => ({ type: 'password', required: true, value: form[key], onChange: (event: { target: HTMLInputElement }) => { change.reset(); setMismatch(false); setForm({ ...form, [key]: event.target.value }); } });
  const submit = (event: FormEvent): void => {
    event.preventDefault();
    if (form.next !== form.again) { setMismatch(true); return; }
    change.mutate(form);
  };
  const problem = mismatch ? TEXT.mismatch : change.error?.message;
  return (
    <main className="login">
      <div className="login-inner">
        <img src={pictureUrl('robot')} alt={TEXT.loginRobot} />
        <form onSubmit={submit}>
          <div><h1>{TEXT.firstTitle(voice)}</h1><p className="muted">{TEXT.firstNote(voice)}</p></div>
          {needsCurrent && <Field label={TEXT.givenPassword} autoComplete="current-password" {...bind('current')} />}
          <Field label={TEXT.newPassword} note={TEXT.newPasswordRule} autoComplete="new-password" minLength={LEAST} error={!!problem} {...bind('next')} />
          <Field label={TEXT.repeatPassword} autoComplete="new-password" error={mismatch} {...bind('again')} />
          {problem && <p className="form-error" role="alert">{problem}</p>}
          <Button type="submit" disabled={form.next.length < LEAST || !form.again || (needsCurrent && !form.current) || change.isPending}>{staff ? TEXT.saveStaffPassword : TEXT.savePassword}</Button>
          <Button kind="quiet" onClick={() => logout.mutate()}>{TEXT.notMe(staff ? fullName : shortName(fullName))}</Button>
        </form>
      </div>
    </main>
  );
}
