import { Slider } from 'ui';
import { formatNumber } from '../lang/index.ts';
import { TEXT } from './text.ts';
import type { WidgetProps } from './types.ts';

/** g = 9,8 m/s² cho THPT. Câu chữ của bài mẫu dựa vào số này. */
const G = 9.8;
/** Vai đặt giữa khung và tay đủ ngắn để từ 0° đến 180° không bị cắt mất. */
const SHOULDER = { x: 170, y: 150 }, ARM = 105;
const radians = (degrees: number): number => (degrees * Math.PI) / 180;
const plotX = (degrees: number): number => 440 + (degrees / 180) * 330;
/** Đỉnh đồ thị luôn cao 195 đơn vị, dù khối lượng và chiều dài là bao nhiêu. */
const plotY = (share: number): number => 280 - share * 195;
const CURVE = `M${Array.from({ length: 37 }, (_, i) => `${plotX(i * 5).toFixed(1)} ${plotY(Math.sin(radians(i * 5))).toFixed(1)}`).join('L')}`;

export function ArmAngle({ params, value, onChange }: WidgetProps<'armAngle'>) {
  const share = Math.sin(radians(value)), torque = formatNumber(params.massKg * G * params.lengthM * share, 2);
  const tipX = SHOULDER.x + ARM * share, tipY = SHOULDER.y + ARM * Math.cos(radians(value)), label = TEXT.angleAt(value, torque);
  return (
    <div className="widget">
      <svg viewBox="0 0 800 330" className="stage angle" role="img" aria-label={label}>
        <path d="M170 20V310" stroke="var(--line-strong)" strokeWidth="2" strokeDasharray="6 7" />
        <path d={`M${SHOULDER.x} ${SHOULDER.y} ${tipX} ${tipY}`} stroke="var(--robot-link)" strokeWidth="26" strokeLinecap="round" />
        <circle cx={SHOULDER.x} cy={SHOULDER.y} r="38" fill="var(--robot-motor)" />
        <circle cx={SHOULDER.x} cy={SHOULDER.y} r="21" fill="none" stroke="var(--robot-detail)" strokeWidth="5" />
        <circle cx={tipX} cy={tipY} r="25" fill="var(--force)" />
        <g transform={`translate(${tipX} ${tipY})`}>
          <path d="M0 28v44m-9-11 9 11 9-11" stroke="var(--force-text)" strokeWidth="5" strokeLinecap="round" fill="none" />
          <text x="16" y="62" className="weight">mg</text>
        </g>
        <path d="M440 280H770M440 280V50" stroke="var(--text-faint)" strokeWidth="2" fill="none" />
        <path d={CURVE} fill="none" stroke="var(--torque)" strokeWidth="4" />
        <path d={`M${plotX(value)} 280V${plotY(share)}`} stroke="var(--text-muted)" strokeWidth="2" strokeDasharray="4 5" />
        <circle cx={plotX(value)} cy={plotY(share)} r="10" fill="var(--force)" />
        <g className="axis"><text x={plotX(0)} y="308" textAnchor="middle">0°</text><text x={plotX(90)} y="308" textAnchor="middle">90°</text><text x="790" y="308" textAnchor="end">180°</text><text x="454" y="60">{TEXT.torqueAxis}</text></g>
      </svg>
      <Slider label={TEXT.angleSlider} valueText={label} min={0} max={180} step={params.stepDeg} value={value} onChange={onChange} />
      <div className="readout"><span>{TEXT.angle(value)}</span><span className="torque">{torque} N·m</span></div>
    </div>
  );
}
