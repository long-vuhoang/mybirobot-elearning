import { useMemo } from 'react';
import { Slider } from 'ui';
import { formatNumber as num } from '../lang/index.ts';
import { springResponse } from './physics.ts';
import { TEXT } from './text.ts';
import type { WidgetProps } from './types.ts';

const T = TEXT.widget;

export function Spring({ params, value, onChange }: WidgetProps<'spring'>) {
  const { adjust, fixed, targetDeg, min, max, step } = params;
  const { curve, overshoot, error } = useMemo(() => springResponse(params, value), [params, value]);
  const x = (t: number): number => 70 + t * 700, y = (degrees: number): number => 262 - (degrees / (targetDeg * 1.9)) * 240;
  const [kp, kd] = adjust === 'kp' ? [value, fixed] : [fixed, value], label = T.springAt(num(kp), num(kd), num(overshoot), num(Math.abs(error)));
  return (
    <div className="widget">
      <svg viewBox="0 0 800 300" className="stage" role="img" aria-label={label}>
        <path d="M70 20V262H776" fill="none" stroke="var(--text-faint)" strokeWidth="2" />
        <path d={`M70 ${y(targetDeg)}H776`} stroke="var(--force)" strokeWidth="3" strokeDasharray="8 8" />
        <text x="770" y={y(targetDeg) - 10} textAnchor="end" className="caption goal">{T.target} {num(targetDeg)}°</text>
        <path d={`M${curve.map(([t, degrees]) => `${x(t).toFixed(1)} ${Math.max(6, y(degrees)).toFixed(1)}`).join('L')}`} fill="none" stroke="var(--series-1)" strokeWidth="5" strokeLinejoin="round" />
        <text x="82" y="34" className="caption">{T.jointAngle}</text><text x="770" y="288" textAnchor="end" className="caption">{T.oneSecond}</text>
      </svg>
      <Slider label={adjust === 'kp' ? T.stiffness : T.damping} valueText={label} min={min} max={max} step={step} value={value} onChange={onChange} />
      <div className="readout"><span>Kp {num(kp)}, Kd {num(kd)}</span><span>{T.overshoot} {num(overshoot)}°</span><span>{T.remaining} {num(Math.abs(error))}°</span></div>
    </div>
  );
}
