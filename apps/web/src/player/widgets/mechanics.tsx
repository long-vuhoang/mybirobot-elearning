/** Hình cơ học: bập bênh, bánh răng, lò xo và giảm chấn, trọng tâm, góc khớp. */
import { useEffect, useMemo, useRef } from 'react';
import { Slider } from 'ui';
import { formatNumber as num, TEXT } from '../../text.ts';
import { springResponse } from './physics.ts';
import type { WidgetProps } from './types.ts';

const G = 10;
const T = TEXT.widget;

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

/** Đường viền bánh răng: mỗi răng là một hình thang. */
function gearPath(teeth: number, radius: number): string {
  const tooth = (2 * Math.PI) / teeth, depth = 11, points: string[] = [];
  for (let i = 0; i < teeth; i++) for (const [at, r] of [[0, radius - depth / 2], [0.22, radius + depth / 2], [0.5, radius + depth / 2], [0.72, radius - depth / 2]] as const) points.push(`${(r * Math.cos((i + at) * tooth)).toFixed(1)} ${(r * Math.sin((i + at) * tooth)).toFixed(1)}`);
  return `M${points.join('L')}Z`;
}

function Gear({ teeth, radius, x, turnsPerSecond, color }: { teeth: number; radius: number; x: number; turnsPerSecond: number; color: string }) {
  const element = useRef<SVGGElement>(null), animation = useRef<Animation>(null);
  useEffect(() => {
    if (document.documentElement.dataset['motion'] === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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

export function Bars({ bars }: { bars: { name: string; share: number; text: string; kind: string }[] }) {
  return <div className="bars">{bars.map(({ name, share, text, kind }) => <div key={name}><span>{name}</span><div className="meter-track" aria-hidden="true"><i data-kind-of={kind} style={{ width: `${Math.min(100, share * 100)}%` }} /></div><span>{text}</span></div>)}</div>;
}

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
