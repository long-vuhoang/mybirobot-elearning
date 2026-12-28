import { Slider } from 'ui';
import { formatNumber as num } from '../lang/index.ts';
import { relationOf } from './physics.ts';
import type { WidgetProps } from './types.ts';


export function Relation({ params, value, onChange }: WidgetProps<'relation'>) {
  const { input, output, limit } = params, y = relationOf(params, value);
  const samples = Array.from({ length: 61 }, (_, i) => input.min + ((input.max - input.min) * i) / 60).map((x) => [x, relationOf(params, x)] as const).filter(([, v]) => Number.isFinite(v));
  const top = Math.max(...samples.map(([, v]) => v), limit?.value ?? 0) * 1.08, px = (x: number): number => 90 + ((x - input.min) / (input.max - input.min)) * 670, py = (v: number): number => 226 - (v / top) * 196;
  const digits = String(input.step).split('.')[1]?.length ?? 0, unit = (u: string): string => (u ? ` ${u}` : ''), read = `${input.label}: ${num(value, digits)}${unit(input.unit)}. ${output.label}: ${num(y, output.digits)}${unit(output.unit)}`;
  return (
    <div className="widget">
      <svg viewBox="0 0 800 270" className="stage" role="img" aria-label={read}>
        <path d="M90 22V226H776" fill="none" stroke="var(--text-faint)" strokeWidth="2" />
        {limit && <><path d={`M90 ${py(limit.value)}H776`} stroke="var(--force)" strokeWidth="3" strokeDasharray="8 8" /><text x="770" y={py(limit.value) - 9} textAnchor="end" className="caption goal">{limit.label}</text></>}
        <path d={`M${samples.map(([x, v]) => `${px(x).toFixed(1)} ${py(v).toFixed(1)}`).join('L')}`} fill="none" stroke="var(--series-1)" strokeWidth="5" strokeLinecap="round" />
        <path d={`M${px(value)} 226V${py(y)}H90`} fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeDasharray="4 6" />
        <circle cx={px(value)} cy={py(y)} r="11" fill="var(--force)" />
        <text x="104" y="34" className="caption">{output.label}{output.unit && ` (${output.unit})`}</text><text x="770" y="258" textAnchor="end" className="caption">{input.label}{input.unit && ` (${input.unit})`}</text>
      </svg>
      <Slider label={input.label} valueText={read} min={input.min} max={input.max} step={input.step} value={value} onChange={onChange} />
      <div className="readout"><span>{input.label} {num(value, digits)}{unit(input.unit)}</span><span>{output.label} {num(y, output.digits)}{unit(output.unit)}</span></div>
    </div>
  );
}
