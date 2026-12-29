/** Bước ba: chọn pin, gạt công tắc, lái thử. Bật mà hỏng thì có bảng báo lỗi giữa màn. */
import { useState } from 'react';
import { Button } from 'ui';
import { useVoice } from '../../../apps/web/src/data/index.ts';
import { BoardPicture } from './boards.tsx';
import { Card } from './Card.tsx';
import { type Drive, Driver } from './Driver.tsx';
import { Pack } from './icons.tsx';
import { PACKS, VOLTS, type Volts } from './parts.ts';
import { Popup } from './Popup.tsx';
import { codeOf, type Verdict } from './rules.ts';
import { TEXT } from './text.ts';

/** idle: chờ học sinh. sliding: pin đang vào. dropping: vừa bật, đang xem chuyện gì xảy ra. rising: giá đang nhấc robot lên. */
export type Busy = 'idle' | 'sliding' | 'dropping' | 'rising';
const byVolts = ({ cause }: Verdict): boolean => cause === 'highVolts' || cause === 'lowVolts';
interface Fixes { onVolts(volts: Volts | null): void; onBoards(): void }

export function PowerCard({ phone, volts, on, busy, verdict, onVolts, onPower, onDrive, onBoards, onFinish }: Fixes & { phone: boolean; volts: Volts | null; on: boolean; busy: Busy; verdict: Verdict | null; onPower(on: boolean): void; onDrive(drive: Drive): void; onFinish(): void }) {
  const voice = useVoice(), standing = verdict?.ending === 'good' || verdict?.ending === 'deaf', still = busy === 'idle';
  /** Điện thoại: thông báo đè lên khung 3D nên phải cất đi được. Có kết quả mới thì hiện lại. */
  const [put, setPut] = useState<Verdict | null>(null), away = phone && !!verdict && put === verdict;
  const said = busy === 'sliding' ? { title: TEXT.sliding, text: TEXT.slidingNote } : busy === 'dropping' ? { title: TEXT.dropping, text: TEXT.droppingNote } : verdict && volts ? TEXT.verdict(verdict, volts, voice) : volts ? { title: TEXT.ready, text: TEXT.readyNote(volts) } : { title: TEXT.chooseBattery, text: TEXT.chooseBatteryNote(voice) };
  return (
    <Card>
      <div className="lap-verdict" data-ending={still ? verdict?.ending : undefined} data-away={away || undefined}>
        <div role="status"><h2>{said.title}</h2><p>{said.text}</p></div>
        {verdict?.ending === 'good' && still && <Button onClick={onFinish}>{TEXT.finish}</Button>}
        {verdict && still && byVolts(verdict) && <Button kind="quiet" onClick={() => onVolts(null)}>{TEXT.otherBattery}</Button>}
        {verdict && still && verdict.missing.length > 0 && <Button kind="quiet" onClick={onBoards}>{TEXT.backToBoards}</Button>}
        {phone && verdict && still && !away && <Button kind="quiet" onClick={() => setPut(verdict)}>{standing ? TEXT.drive : TEXT.close}</Button>}
      </div>
      <h3>{TEXT.battery}</h3>
      <div className="lap-packs" role="group" aria-label={TEXT.battery}>{VOLTS.map((one) => <button key={one} type="button" aria-pressed={volts === one} disabled={on || !still} onClick={() => { if (one !== volts) onVolts(one); }}><Pack label={TEXT.volts(one)} color={PACKS[one].color} /><small aria-hidden="true">{TEXT.batteries[one]}</small><span className="sr-only">{TEXT.battery} {TEXT.volts(one)}</span></button>)}</div>
      <h3 id="lap-power">{TEXT.power}</h3>
      <button type="button" className="lap-switch" role="switch" aria-checked={on} aria-labelledby="lap-power" disabled={!volts || !still} onClick={() => onPower(!on)}><i /><span>{on ? TEXT.on : TEXT.off}</span></button>
      <Driver live={standing && on && still} heard={verdict?.ending === 'good' && on} onDrive={onDrive} />
    </Card>
  );
}

/** Bảng báo lỗi: mã lỗi, vì sao, và hình những khối còn thiếu. */
export function PowerReport({ verdict, volts, from, onVolts, onBoards, onClose }: Fixes & { verdict: Verdict; volts: Volts; from(): DOMRect | null; onClose(): void }) {
  const { title, text } = TEXT.verdict(verdict, volts, useVoice()), wrongPack = byVolts(verdict);
  return (
    <Popup label={title} kind="error" from={from} onClose={onClose}>{(close) => (
      <>
        <span className="lap-code">{TEXT.code(codeOf(verdict))}</span>
        <h2>{title}</h2>
        <p>{text}</p>
        {(verdict.missing.length > 0 || wrongPack) && <div className="lap-missing" aria-hidden="true">{wrongPack && <Pack label={TEXT.volts(volts)} color={PACKS[volts].color} />}{verdict.missing.map((id) => <BoardPicture key={id} id={id} scale={id === 'brain' ? 0.5 : 0.72} />)}</div>}
        <div className="lap-choices">
          {wrongPack && <Button autoFocus onClick={() => close(() => onVolts(null))}>{TEXT.otherBattery}</Button>}
          {verdict.missing.length > 0 && <Button autoFocus={!wrongPack} kind={wrongPack ? 'quiet' : 'primary'} onClick={() => close(onBoards)}>{TEXT.backToBoards}</Button>}
          <Button kind="quiet" onClick={() => close()}>{TEXT.lookAgain}</Button>
        </div>
      </>
    )}</Popup>
  );
}
