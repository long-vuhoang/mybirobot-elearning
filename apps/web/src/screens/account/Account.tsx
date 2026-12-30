import type { Me, Settings } from 'contracts';
import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { Button, Field } from 'ui';
import { Link } from 'wouter';
import { chime, muteSounds } from '../../celebrate/index.ts';
import { useChangePassword, useLogout, useSaveSettings, useVoice } from '../../data/index.ts';
import { TEXT } from './text.ts';
import './account.css';

const TABS = ['account', 'screen'] as const;

export function Account({ me }: { me: Me }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('account'), names = { account: TEXT.account, screen: me.class ? TEXT.screen : TEXT.staffScreen };
  const onKey = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const other = tab === 'account' ? 'screen' : 'account';
    setTab(other);
    document.getElementById(`tab-${other}`)?.focus();
  };
  return (
    <main className="account scalable">
      <div role="tablist" aria-label={TEXT.accountTabs} aria-orientation="vertical" className="account-tabs" onKeyDown={onKey}>
        {TABS.map((id) => <button key={id} id={`tab-${id}`} type="button" role="tab" aria-selected={tab === id} aria-controls="account-panel" tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}>{names[id]}</button>)}
      </div>
      <div role="tabpanel" id="account-panel" aria-labelledby={`tab-${tab}`} className="account-panel">{tab === 'account' ? <Profile me={me} /> : <ScreenSettings settings={me.settings} student={me.class !== null} />}</div>
    </main>
  );
}

function Profile({ me }: { me: Me }) {
  const logout = useLogout(), voice = useVoice();
  const rows = [[TEXT.fullName, me.displayName], ...(me.class ? [[TEXT.classLabel, me.class.name]] : []), [TEXT.school, me.school.name], [TEXT.username, me.username]];
  return (
    <>
      <section>
        <h1>{TEXT.accountTitle(voice)}</h1>
        <dl>{rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        <p className="muted small">{me.class ? TEXT.accountNote(voice) : TEXT.staffNote}</p>
      </section>
      <hr />
      <PasswordForm />
      <hr />
      {me.class && (
        <>
          <section>
            <h2>{TEXT.welcome}</h2>
            <p className="muted small">{TEXT.welcomeNote}</p>
            <Link href="/chao" className="button quiet">{TEXT.replayWelcome}</Link>
          </section>
          <hr />
        </>
      )}
      <Button kind="quiet" onClick={() => logout.mutate()}>{TEXT.logout}</Button>
    </>
  );
}

function PasswordForm() {
  const change = useChangePassword(), [current, setCurrent] = useState(''), [next, setNext] = useState('');
  const submit = (event: FormEvent): void => { event.preventDefault(); change.mutate({ current, next }, { onSuccess: () => { setCurrent(''); setNext(''); } }); };
  const edit = (set: (value: string) => void) => (event: { target: HTMLInputElement }): void => { change.reset(); set(event.target.value); };
  return (
    <form onSubmit={submit}>
      <h2>{TEXT.changePassword}</h2>
      <Field label={TEXT.currentPassword} type="password" autoComplete="current-password" value={current} onChange={edit(setCurrent)} />
      <Field label={TEXT.newPassword} type="password" autoComplete="new-password" note={TEXT.passwordRule} value={next} onChange={edit(setNext)} />
      {change.isError && <p className="form-error" role="alert">{change.error.message}</p>}
      <Button type="submit" disabled={!current || next.length < 8 || change.isPending}>{change.isSuccess ? TEXT.passwordSaved : TEXT.changePassword}</Button>
    </form>
  );
}

/** Khu quản trị không có chuyển động hay âm thanh của bài học, nên chỉ chỉnh nền và cỡ chữ. */
function ScreenSettings({ settings, student }: { settings: Settings; student: boolean }) {
  const save = useSaveSettings(), voice = useVoice();
  const groups: { key: keyof Settings; hue: number; name: string; note: string; options: [string, Partial<Settings>][] }[] = [
    { key: 'theme', hue: 2, name: TEXT.theme, note: TEXT.themeNote, options: [[TEXT.dark, { theme: 'dark' }], [TEXT.light, { theme: 'light' }]] },
    { key: 'textSize', hue: 3, name: TEXT.textSize, note: student ? TEXT.textSizeNote : TEXT.staffTextSizeNote, options: [[TEXT.normal, { textSize: 'normal' }], [TEXT.large, { textSize: 'large' }]] },
    { key: 'motion', hue: 5, name: TEXT.motion, note: TEXT.motionNote(voice), options: [[TEXT.full, { motion: 'full' }], [TEXT.reduced, { motion: 'reduced' }]] },
    { key: 'sound', hue: 1, name: TEXT.sound, note: TEXT.soundNote, options: [[TEXT.on, { sound: 'on' }], [TEXT.off, { sound: 'off' }]] },
  ];
  return (
    <section>
      <h1>{student ? TEXT.screen : TEXT.staffScreen}</h1>
      {groups.filter(({ key }) => student || key === 'theme' || key === 'textSize').map(({ key, hue, name, note, options }) => (
        <div key={key} className="setting" data-hue={hue}>
          <div><strong>{name}</strong><p className="muted small">{note}</p></div>
          <div role="group" aria-label={name}>{options.map(([label, change]) => <button key={label} type="button" aria-pressed={settings[key] === change[key]} onClick={() => { save.mutate(change); if (change.sound === 'on') { muteSounds(false); chime(); } }}>{label}</button>)}</div>
        </div>
      ))}
    </section>
  );
}
