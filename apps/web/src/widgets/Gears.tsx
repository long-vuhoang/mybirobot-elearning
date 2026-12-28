import { useEffect, useRef } from 'react';
import { Slider } from 'ui';
import { formatNumber as num } from '../lang/index.ts';
import { TEXT } from './text.ts';
import type { WidgetProps } from './types.ts';

const T = TEXT.widget;

/** Đường viền bánh răng: mỗi răng là một hình thang. */
function gearPath(teeth: number, radius: number): string {
  const tooth = (2 * Math.PI) / teeth, depth = 11, points: string[] = [];
  for (let i = 0; i < teeth; i++) for (const [at, r] of [[0, radius - depth / 2], [0.22, radius + depth / 2], [0.5, radius + depth / 2], [0.72, radius - depth / 2]] as const) points.push(`${(r * Math.cos((i + at) * tooth)).toFixed(1)} ${(r * Math.sin((i + at) * tooth)).toFixed(1)}`);
  return `M${points.join('L')}Z`;
}

function Gear({ teeth, radius, x, turnsPerSecond, color }: { teeth: number; radius: number; x: number; turnsPerSecond: number; color: string }) {
  const element = useRef<SVGGElement>(null), animation = useRef<Animation>(null);
  useEffect(() => {
    if (document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const spin = element.current!.animate([{ transform: 'rotate(0turn)' }, { transform: 'rotate(1turn)' }], { duration: 1000, iterations: Infinity });
    animation.current = spin;
    return () => spin.cancel();
  }, []);
  useEffect(() => animation.current?.updatePlaybackRate(turnsPerSecond), [turnsPerSecond]);
  return (
    <g transform={`translate(${x} 150)`}><g ref={element}>
      <path d={gearPath(teeth, radius)} fill={color} /><circle r={radius * 0.3} fill="var(--stage)" /><circle cx={radius * 0.62} r={Math.max(4, radius * 0.1)} fill="var(--robot-detail)" />
    </g></g>
  );
}

export function Gears({ params, value, onChange }: WidgetProps<'gears'>) {
  const { driverTeeth, minTeeth, maxTeeth, stepTeeth, motorNm, motorRpm, show } = params, numbers = show === 'numbers';
  const ratio = value / driverTeeth, scale = 128 / Math.max(maxTeeth, driverTeeth), [small, big] = [driverTeeth * scale, value * scale];
  const torque = motorNm * ratio, rpm = motorRpm / ratio, most = { torque: (motorNm * maxTeeth) / driverTeeth, rpm: (motorRpm * driverTeeth) / minTeeth };
  // Quay chậm lại cho mắt theo kịp: 60 vòng mỗi phút vẽ thành 0,25 vòng mỗi giây.
  const shown = motorRpm / 240, label = numbers ? T.gearsAt(value, num(torque), num(rpm)) : T.gearsWords(value, driverTeeth);
  return (
    <div className="widget">
      <svg viewBox="0 0 800 300" className="stage" role="img" aria-label={label}>
        <Gear teeth={driverTeeth} radius={small} x={400 - big} turnsPerSecond={shown} color="var(--robot-link)" />
        <Gear teeth={value} radius={big} x={400 + small} turnsPerSecond={-shown / ratio} color="var(--force)" />
        <text x="24" y="284" className="caption">{T.driver}{numbers && `: ${driverTeeth} ${T.teeth}`}</text>
        <text x="776" y="284" textAnchor="end" className="caption">{T.driven}{numbers && `: ${value} ${T.teeth}`}</text>
      </svg>
      <Slider label={T.drivenTeeth} valueText={label} min={minTeeth} max={maxTeeth} step={stepTeeth} value={value} onChange={onChange} />
      <Bars bars={[{ name: T.strength, share: torque / most.torque, text: numbers ? `${num(torque)} N·m` : '', kind: 'torque' }, { name: T.speed, share: rpm / most.rpm, text: numbers ? `${num(rpm)} ${T.rpm}` : '', kind: 'distance' }]} />
    </div>
  );
}

function Bars({ bars }: { bars: { name: string; share: number; text: string; kind: string }[] }) {
  return <div className="bars">{bars.map(({ name, share, text, kind }) => <div key={name}><span>{name}</span><div className="meter-track" aria-hidden="true"><i data-kind-of={kind} style={{ width: `${Math.min(100, share * 100)}%` }} /></div><span>{text}</span></div>)}</div>;
}
