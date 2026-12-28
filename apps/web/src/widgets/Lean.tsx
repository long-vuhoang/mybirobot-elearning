import { Slider } from 'ui';
import { formatNumber as num } from '../lang/index.ts';
import { TEXT } from './text.ts';
import type { WidgetProps } from './types.ts';

const T = TEXT.widget;

export function Lean({ params, value, onChange }: WidgetProps<'lean'>) {
  const { footCm, heightCm, minCm, maxCm, stepCm, show } = params, half = footCm / 2, fallen = Math.abs(value) > half;
  const scale = 190 / Math.max(maxCm, -minCm, half), angle = (Math.asin(Math.max(-0.9, Math.min(0.9, value / heightCm))) * 180) / Math.PI;
  const bodyX = 400 + value * scale, margin = half - Math.abs(value);
  const state = fallen ? T.falling : show === 'numbers' ? T.marginOf(num(margin)) : T.standing;
  // Thân nghiêng theo đúng vị trí trọng tâm trên hình, không theo tỉ lệ chiều cao thật.
  const tilt = (Math.atan2(value * scale, 150) * 180) / Math.PI;
  return (
    <div className="widget">
      <svg viewBox="0 0 800 300" className="stage" role="img" aria-label={`${T.leanAt(num(angle, 0))} ${state}`}>
        <path d="M120 262H680" stroke="var(--line-strong)" strokeWidth="3" />
        <rect x={400 - half * scale} y="246" width={footCm * scale} height="16" rx="6" fill={fallen ? 'var(--retry-text)' : 'var(--ok-text)'} />
        <g transform={`rotate(${tilt} 400 246)`}>
          <path d="M400 240V130" stroke="var(--robot-link)" strokeWidth="24" strokeLinecap="round" />
          <circle cx="400" cy="236" r="15" fill="var(--robot-motor)" /><circle cx="400" cy="168" r="17" fill="var(--robot-motor)" /><circle cx="400" cy="168" r="7" fill="var(--robot-detail)" />
          <rect x="352" y="52" width="96" height="84" rx="16" fill="var(--robot-motor)" /><rect x="366" y="68" width="68" height="20" rx="8" fill="var(--robot-detail)" />
        </g>
        <path d={`M${bodyX} 96V262`} stroke="var(--force)" strokeWidth="4" strokeDasharray="9 8" /><path d={`M${bodyX - 11} 246l11 16 11-16`} fill="none" stroke="var(--force)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={bodyX} cy="96" r="12" fill="var(--force)" />
        <text x="30" y="288" className="caption">{T.back}</text><text x="770" y="288" textAnchor="end" className="caption">{T.front}</text>
      </svg>
      <Slider label={T.massCenter} valueText={state} min={minCm} max={maxCm} step={stepCm} value={value} onChange={onChange} />
      <div className="readout">{show === 'numbers' && <span>{T.massCenter} {num(value)} cm</span>}<span className={fallen ? 'over' : undefined}>{state}</span></div>
    </div>
  );
}
