import { CARDS } from 'lab2d';
import { Slider } from 'ui';
import type { Lab2dPayload } from './reward.ts';
import { TEXT } from './text.ts';
import type { Env } from './training.ts';

const CARD_LOOK: Record<string, { hue: number; icon: string }> = {
  spin: { hue: 3, icon: 'M38 16a16 16 0 1 0 2 12M40 8v9h-9' },
  still: { hue: 5, icon: 'M24 10v20M24 38a4 4 0 1 0 0-8a4 4 0 1 0 0 8M14 8h20' },
  up: { hue: 2, icon: 'M24 38V18M24 18a4 4 0 1 0 0-8a4 4 0 1 0 0 8M14 40h20' },
};
const WEIGHTS = [{ key: 'up', min: 0, hue: 2 }, { key: 'spin', min: -1, hue: 3 }, { key: 'force', min: 0, hue: 5 }] as const;

/** Ba cách đặt phần thưởng: thẻ cho lớp 5, thanh trượt cho THCS, code cho THPT. */
export function RewardPanel({ env, payload, onChange }: { env: Env; payload: Lab2dPayload; onChange(payload: Lab2dPayload): void }) {
  if (payload.mode === 'cards') return (
    <div className="lab-cards">
      {CARDS.map(({ id, label }) => (
        <button key={id} type="button" className="lab-card" data-hue={CARD_LOOK[id]!.hue} aria-pressed={payload.card === id} onClick={() => onChange({ ...payload, card: id })}>
          <svg width="50" height="50" viewBox="0 0 48 48" fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={CARD_LOOK[id]!.icon} /></svg>{label}
        </button>
      ))}
    </div>
  );
  if (payload.mode === 'sliders') return (
    <div className="lab-weights">
      {WEIGHTS.map(({ key, min, hue }) => {
        const value = payload.weights[key], punishes = key === 'force' || value < 0, text = value === 0 ? TEXT.notCounted : punishes ? TEXT.penalty(Math.abs(value)) : TEXT.bonus(value);
        return (
          <div key={key} data-hue={hue}>
            <div><strong>{TEXT.weights[key]}</strong><span data-effect={value === 0 ? 'none' : punishes ? 'penalty' : 'bonus'}>{text}</span></div>
            {/* Cộng dồn 0,1 ra số lẻ như 0,30000000000000004, làm tròn để máy chủ nhận đúng số học sinh thấy. */}
            <Slider label={TEXT.weights[key]} valueText={text} quantity={key} min={min} max={1} step={0.1} value={value} onChange={(next) => onChange({ ...payload, weights: { ...payload.weights, [key]: Math.round(next * 10) / 10 } })} />
          </div>
        );
      })}
    </div>
  );
  return (
    <div className="lab-code">
      <textarea value={payload.code} onChange={(event) => onChange({ ...payload, code: event.target.value })} aria-label={TEXT.code} rows={11} wrap="off" spellCheck={false} autoCapitalize="off" autoComplete="off" />
      <span className="muted small">{TEXT.codeUnits[env]}</span>
    </div>
  );
}
