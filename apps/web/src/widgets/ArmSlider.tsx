import { Slider } from 'ui';
import { formatNumber } from '../lang/index.ts';
import { TEXT } from './text.ts';
import type { WidgetProps } from './types.ts';

/** g = 10 m/s² để ra số chẵn cho THCS. Câu chữ của bài mẫu dựa vào số này. */
const G = 10;
const JOINT_X = 120, REACH = 600, WIDTH = 800, ARC_RADIUS = 78, ARC_START = -1.9;
/** Vạch giới hạn nằm ở 62,5% thanh, nên cả thanh ứng với 1,6 lần giới hạn. */
const BAR_SPAN = 1.6;

const arcPoint = (angle: number, radius: number): string => `${(JOINT_X + radius * Math.cos(angle)).toFixed(1)} ${(122 + radius * Math.sin(angle)).toFixed(1)}`;

export function ArmSlider({ params, value, onChange }: WidgetProps<'armSlider'>) {
  const { massKg, limitNm, minCm, maxCm, stepCm, show } = params, numbers = show === 'numbers';
  const torque = (massKg * G * value) / 100, over = torque > limitNm + 1e-3;
  const xOf = (cm: number): number => JOINT_X + (cm / maxCm) * REACH, x = xOf(value);
  const load = torque / limitNm, arcWidth = 4 + load * 5.5, arcEnd = ARC_START + Math.min(2.2, 0.5 + load * 1.1);
  const effort = TEXT.effort[over ? 'over' : load < 0.36 ? 'light' : load < 0.7 ? 'medium' : 'heavy'];
  const label = numbers ? TEXT.armAt(formatNumber(value), formatNumber(torque)) : TEXT.armFeels(effort);
  const [left, right] = [xOf(minCm) / WIDTH, xOf(maxCm) / WIDTH];

  return (
    <div className="widget">
      <svg viewBox="0 0 800 306" className="stage" role="img" aria-label={label}>
        <path d="M120 94 716 110V132L120 150Z" fill="var(--robot-link)" />
        <path d="M150 108 690 117" stroke="var(--robot-detail)" strokeWidth="3" strokeLinecap="round" />
        <path d="M712 104l42-6v14l-20 5v9l20 5v14l-42-6z" fill="var(--robot-detail)" />
        <circle cx="120" cy="122" r="60" fill="var(--robot-motor)" />
        <circle cx="120" cy="122" r="36" fill="none" stroke={over ? 'var(--force)' : 'var(--robot-detail)'} strokeWidth="7" />
        <circle cx="120" cy="122" r="11" fill={over ? 'var(--force)' : 'var(--robot-detail)'} />
        <g fill="var(--robot-detail)"><circle cx="120" cy="74" r="4" /><circle cx="120" cy="170" r="4" /><circle cx="72" cy="122" r="4" /><circle cx="168" cy="122" r="4" /></g>
        <path d={`M${arcPoint(ARC_START, ARC_RADIUS)}A${ARC_RADIUS} ${ARC_RADIUS} 0 0 1 ${arcPoint(arcEnd, ARC_RADIUS)}`} fill="none" stroke="var(--force)" strokeWidth={arcWidth} strokeLinecap="round" />
        <path d={`M${arcPoint(arcEnd, ARC_RADIUS - 8 - arcWidth)}L${arcPoint(arcEnd, ARC_RADIUS + 8 + arcWidth)}L${arcPoint(arcEnd + 0.2 + arcWidth * 0.012, ARC_RADIUS)}Z`} fill="var(--force)" />
        <g transform={`translate(${x} 0)`}>
          <path d="M0 122V182" stroke="var(--text-muted)" strokeWidth="4" />
          <rect x="-32" y="178" width="64" height="64" rx="10" fill="var(--force)" />
          {numbers && <text y="217" textAnchor="middle" className="mass">{formatNumber(massKg)} kg</text>}
        </g>
        {numbers && <>
          <path d={`M120 262H${x}M120 254V270M${x} 254V270`} fill="none" stroke="var(--distance)" strokeWidth="2.5" />
          <text x={Math.max(160, (120 + x) / 2)} y="294" textAnchor="middle" className="distance">{formatNumber(value)} cm</text>
        </>}
      </svg>
      <Slider label={TEXT.distanceSlider} valueText={label} quantity="distance" min={minCm} max={maxCm} step={stepCm} value={value} onChange={onChange}
        style={{ marginLeft: `calc(${left * 100}% - 16px)`, width: `calc(${(right - left) * 100}% + 32px)` }} />
      <div className="meter">
        <div className="readout"><span>{numbers ? TEXT.torqueAtElbow : TEXT.motorFeels}</span><span className={over ? 'over' : undefined}>{numbers ? `${formatNumber(torque)} N·m` : effort}</span></div>
        <div className="meter-track" aria-hidden="true"><i className={over ? 'over' : undefined} style={{ width: `${Math.min(100, (load / BAR_SPAN) * 100)}%` }} /><b /></div>
        <span className="meter-limit">{numbers ? TEXT.holdLimit(formatNumber(limitNm)) : TEXT.tooHeavyFrom}</span>
      </div>
    </div>
  );
}
