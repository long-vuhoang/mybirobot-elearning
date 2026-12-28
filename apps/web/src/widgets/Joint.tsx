import { Slider } from 'ui';
import { formatNumber as num } from '../lang/index.ts';
import { TEXT } from './text.ts';
import type { WidgetProps } from './types.ts';

const T = TEXT.widget;

const PART_LABEL = { hip: T.hip, knee: T.knee, elbow: T.elbow };

export function Joint({ params, value, onChange }: WidgetProps<'joint'>) {
  const { part, minDeg, maxDeg, stepDeg, ghostDeg, show } = params, base = { x: 400, y: part === 'hip' ? 90 : 150 };
  // Robot nhìn sang phải. Hông và khuỷu: góc âm là đưa ra trước. Gối: góc âm là gập ra sau. Đúng dấu của robot thật.
  const tip = (degrees: number, length = 130): string => { const a = ((part === 'knee' ? 1 : -1) * degrees * Math.PI) / 180; return `${(base.x + length * Math.sin(a)).toFixed(1)} ${(base.y + length * Math.cos(a)).toFixed(1)}`; };
  const limb = (degrees: number, ghost = false) => {
    const [x, y] = tip(degrees).split(' ').map(Number) as [number, number];
    return <g opacity={ghost ? 0.35 : 1}><path d={`M${base.x} ${base.y}L${x} ${y}`} stroke={ghost ? 'var(--force)' : 'var(--robot-link)'} strokeWidth="28" strokeLinecap="round" strokeDasharray={ghost ? '2 0' : undefined} /><circle cx={x} cy={y} r="19" fill={ghost ? 'var(--force)' : 'var(--robot-detail)'} /></g>;
  };
  const label = show === 'numbers' ? `${PART_LABEL[part]} ${num(value)}°` : PART_LABEL[part];
  return (
    <div className="widget">
      <svg viewBox="0 0 800 310" className="stage" role="img" aria-label={label}>
        <path d={`M${base.x} ${base.y}V300`} stroke="var(--line-strong)" strokeWidth="3" strokeDasharray="7 8" />
        {part === 'hip' ? <rect x="340" y="6" width="120" height="70" rx="16" fill="var(--robot-motor)" /> : <><path d={`M400 20V${base.y}`} stroke="var(--robot-link)" strokeWidth="32" strokeLinecap="round" /><circle cx="400" cy="24" r="22" fill="var(--robot-motor)" /></>}
        {ghostDeg !== undefined && limb(ghostDeg, true)}{limb(value)}
        <circle cx={base.x} cy={base.y} r="30" fill="var(--robot-motor)" /><circle cx={base.x} cy={base.y} r="15" fill="none" stroke="var(--robot-detail)" strokeWidth="5" />
        {value !== 0 && <path d={`M${tip(0, 62)}A62 62 0 0 ${(part === 'knee') === value > 0 ? 0 : 1} ${tip(value, 62)}`} fill="none" stroke="var(--force)" strokeWidth="6" strokeLinecap="round" />}
        <text x="30" y="296" className="caption">{T.back}</text><text x="770" y="296" textAnchor="end" className="caption">{T.front}</text>
      </svg>
      <Slider label={PART_LABEL[part]} valueText={label} min={minDeg} max={maxDeg} step={stepDeg} value={value} onChange={onChange} />
      {show === 'numbers' && <div className="readout"><span>{PART_LABEL[part]}</span><span>{num(value)}°</span></div>}
    </div>
  );
}
