import { useState, type FormEvent } from 'react';
import { Button, Field, Logo } from 'ui';
import { SHOW_DRAFTS, useLogin } from '../data/index.tsx';
import { DEMO_SCHOOL, DEMO_USERS } from '../data/fake.ts';
import { pictureUrl } from '../pictures.ts';
import { TEXT } from '../text.ts';

export function Login() {
  const login = useLogin(), [form, setForm] = useState({ schoolCode: '', username: '', password: '' });
  const bind = (key: keyof typeof form) => ({ value: form[key], error: login.isError, onChange: (event: { target: HTMLInputElement }) => { login.reset(); setForm({ ...form, [key]: event.target.value }); } });
  const submit = (event: FormEvent): void => { event.preventDefault(); login.mutate(form); };
  return (
    <main className="login">
      <div className="login-inner">
        <img src={pictureUrl('robot')} alt={TEXT.loginRobot} />
        <form onSubmit={submit}>
          <span className="logo"><Logo size={30} /><strong>{TEXT.brand}</strong></span>
          <div><h1>{TEXT.loginTitle}</h1><p className="muted">{TEXT.loginNote}</p></div>
          <Field label={TEXT.schoolCode} autoComplete="organization" required {...bind('schoolCode')} />
          <Field label={TEXT.username} autoComplete="username" autoCapitalize="none" spellCheck={false} required {...bind('username')} />
          <Field label={TEXT.password} type="password" autoComplete="current-password" required {...bind('password')} />
          {login.isError && <p className="form-error" role="alert">{login.error.message}</p>}
          <Button type="submit" disabled={login.isPending}>{TEXT.login}</Button>
          <p className="muted small">{TEXT.forgot}</p>
          {SHOW_DRAFTS && (
            <fieldset className="demo">
              <legend>{TEXT.demoTitle}</legend>
              {DEMO_USERS.map((user) => <Button key={user.username} kind="quiet" onClick={() => login.mutate({ schoolCode: DEMO_SCHOOL, username: user.username, password: 'thu' })}>{TEXT.className(user.className)}</Button>)}
            </fieldset>
          )}
        </form>
      </div>
    </main>
  );
}
