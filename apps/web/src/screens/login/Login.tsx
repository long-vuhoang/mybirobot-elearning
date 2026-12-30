import { useState, type FormEvent } from 'react';
import { Button, Field } from 'ui';
import { DEMO_ADMIN, DEMO_ENTRY, DEMO_PASSWORD, DEMO_SCHOOL, DEMO_USERS, SHOW_DRAFTS, TOUR_USERS, useLogin } from '../../data/index.ts';
import { pictureUrl } from '../../pictures/index.ts';
import { MailButton } from '../../shell/index.ts';
import { TEXT } from './text.ts';
import './login.css';

export function Login() {
  const login = useLogin(), [form, setForm] = useState({ schoolCode: '', username: '', password: '' });
  const bind = (key: keyof typeof form) => ({ value: form[key], error: login.isError, onChange: (event: { target: HTMLInputElement }) => { login.reset(); setForm({ ...form, [key]: event.target.value }); } });
  const submit = (event: FormEvent): void => { event.preventDefault(); login.mutate(form); };
  return (
    <main className="login">
      <MailButton corner />
      <div className="login-inner">
        <img src={pictureUrl('robot')} alt={TEXT.loginRobot} />
        <form onSubmit={submit}>
          <strong className="site-name" data-big>{TEXT.brand}</strong>
          <div><h1>{TEXT.loginTitle}</h1><p className="muted">{TEXT.loginNote}</p></div>
          <Field label={TEXT.schoolCode} autoComplete="organization" required {...bind('schoolCode')} />
          <Field label={TEXT.username} autoComplete="username" autoCapitalize="none" spellCheck={false} required {...bind('username')} />
          <Field label={TEXT.password} type="password" autoComplete="current-password" required {...bind('password')} />
          {login.isError && <p className="form-error" role="alert">{login.error.message}</p>}
          <Button type="submit" disabled={login.isPending}>{TEXT.login}</Button>
          <p className="muted small">{TEXT.forgot}</p>
          {SHOW_DRAFTS && (
            <fieldset className="demo" data-tours="">
              <legend>{TEXT.tourTitle}</legend>
              {TOUR_USERS.map((user) => <Button key={user.username} disabled={login.isPending} onClick={() => login.mutate({ schoolCode: DEMO_SCHOOL, username: user.username, password: DEMO_ENTRY }, { onSuccess: () => location.assign('/') })}>{TEXT.tours[user.level]}</Button>)}
              <p className="muted small">{TEXT.tourNote}</p>
            </fieldset>
          )}
          {SHOW_DRAFTS && (
            <fieldset className="demo">
              <legend>{TEXT.demoTitle}</legend>
              {DEMO_USERS.map((user) => <Button key={user.username} kind="quiet" onClick={() => login.mutate({ schoolCode: DEMO_SCHOOL, username: user.username, password: DEMO_ENTRY })}>{TEXT.className(user.className)}</Button>)}
              {DEMO_ADMIN && <Button kind="quiet" onClick={() => login.mutate({ schoolCode: DEMO_SCHOOL, username: DEMO_ADMIN!.username, password: DEMO_ENTRY })}>{TEXT.demoAdmin}</Button>}
              <p className="muted small">{TEXT.demoNote(DEMO_SCHOOL, [...DEMO_USERS, ...(DEMO_ADMIN ? [DEMO_ADMIN] : [])].map(({ username }) => username), DEMO_PASSWORD)}</p>
            </fieldset>
          )}
        </form>
      </div>
    </main>
  );
}
