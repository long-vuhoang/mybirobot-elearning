import type { RecordingSample } from 'mybirobot-sdk';
import { useMemo } from 'react';
import { TEXT } from './text.ts';
import { deadZoneOf, velocityCurve } from './velocity.ts';

const LEFT = 34, RIGHT = 650, BOTTOM = 106, TOP = 10, TOP_SPEED = 0.5;
const y = (speed: number): number => BOTTOM - (Math.max(0, Math.min(TOP_SPEED * 1.04, speed)) / TOP_SPEED) * (BOTTOM - TOP);

/** Vận tốc robot được lệnh và vận tốc nó thật sự đi. Khoảng cách giữa hai đường là điều bài học muốn học sinh thấy. */
export function VelocityChart({ recording, showZone }: { recording: readonly RecordingSample[] | null; showZone: boolean }) {
  const curve = useMemo(() => velocityCurve(recording ?? []), [recording]), zone = useMemo(() => (recording && showZone ? deadZoneOf(recording) : null), [recording, showZone]);
  const seconds = curve.at(-1)?.time ?? null, x = (time: number): number => LEFT + (time / (seconds ?? 1)) * (RIGHT - LEFT);
  const line = (of: 'command' | 'real'): string => (curve.length > 1 ? `M${curve.map((point) => `${x(point.time).toFixed(1)} ${y(point[of]).toFixed(1)}`).join('L')}` : '');
  return (
    <div className="bot-chart">
      <div><strong>{TEXT.chart}</strong>
        <span><svg width="22" height="6" aria-hidden="true"><path d="M0 3h22" stroke="var(--force)" strokeWidth="3" strokeDasharray="6 4" /></svg>{TEXT.chartCommand}</span>
        <span><svg width="22" height="6" aria-hidden="true"><path d="M0 3h22" stroke="var(--series-1)" strokeWidth="3" /></svg>{TEXT.chartReal}</span></div>
      <svg viewBox="0 0 660 132" role="img" aria-label={TEXT.chartLabel(seconds)}>
        {zone && <rect x={x(zone.from)} y="6" width={x(zone.to) - x(zone.from)} height="100" fill="var(--retry-bg)" />}
        <path d="M34 10H650M34 58H650M34 106H650" stroke="var(--line-strong)" />
        <text x="26" y="15" textAnchor="end">0,5</text><text x="26" y="111" textAnchor="end">0</text>
        {seconds !== null && <><text x="34" y="128">{TEXT.wholeSeconds(0)}</text><text x="650" y="128" textAnchor="end">{TEXT.wholeSeconds(seconds)}</text></>}
        <path d={line('command')} fill="none" stroke="var(--force)" strokeWidth="2.5" strokeDasharray="7 5" />
        <path d={line('real')} fill="none" stroke="var(--series-1)" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
