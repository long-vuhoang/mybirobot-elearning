import { Slider } from 'ui';
import { formatNumber as num } from '../lang/index.ts';
import { TEXT } from './text.ts';
import type { WidgetProps } from './types.ts';

const T = TEXT.widget;
const G = 10;

export function Seesaw({ params, value, onChange }: WidgetProps<'seesaw'>) {
  const { leftKg, leftCm, rightKg, minCm, maxCm, stepCm, show } = params, numbers = show === 'numbers';
  const left = (leftKg * G * leftCm) / 100, right = (rightKg * G * value) / 100, difference = right - left;
  const tilt = Math.max(-11, Math.min(11, difference * 5)), balanced = Math.abs(difference) < 1e-6;
  const scale = 330 / maxCm, state = balanced ? T.balanced : difference > 0 ? T.tiltRight : T.tiltLeft;
  const label = numbers ? `${T.leftSide} ${num(left)} N·m, ${T.rightSide.toLowerCase()} ${num(right)} N·m. ${state}` : state;
  const box = (kg: number, x: number, color: string) => {
    const size = Math.max(numbers ? 66 : 0, 34 + Math.min(40, kg * 9));
    return <g><rect x={x - size / 2} y={-9 - size} width={size} height={size} rx="9" fill={color} />{numbers && <text x={x} y={-9 - size / 2 + 7} textAnchor="middle" className={x < 0 ? 'mass light' : 'mass'}>{num(kg)} kg</text>}</g>;
  };
  return (
    <div className="widget">
      <svg viewBox="0 0 800 290" className="stage" role="img" aria-label={label}>
        <path d="M400 168 456 262H344Z" fill="var(--robot-motor)" />
        <g style={{ transform: `translate(400px, 160px) rotate(${tilt}deg)` }} className="tilting">
          <rect x="-360" y="-9" width="720" height="18" rx="9" fill="var(--robot-link)" />
          {box(leftKg, -leftCm * scale, 'var(--robot-motor-light)')}{box(rightKg, value * scale, 'var(--force)')}
          <circle r="9" fill="var(--robot-detail)" />
        </g>
        {numbers && <>
          <text x={400 - (leftCm * scale) / 2} y="284" textAnchor="middle" className="distance">{num(leftCm)} cm</text>
          <text x={400 + (value * scale) / 2} y="284" textAnchor="middle" className="distance">{num(value)} cm</text>
        </>}
      </svg>
      <Slider label={T.rightBox} valueText={label} quantity="distance" min={minCm} max={maxCm} step={stepCm} value={value} onChange={onChange}
        style={{ marginLeft: `calc(${50 + ((minCm * scale) / 800) * 100}% - 16px)`, width: `calc(${(((maxCm - minCm) * scale) / 800) * 100}% + 32px)` }} />
      <div className="readout">{numbers ? <><span>{T.leftSide} {num(left)} N·m</span><span className="torque">{T.rightSide} {num(right)} N·m</span></> : <span>{state}</span>}</div>
    </div>
  );
}
