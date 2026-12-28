import { Slider } from 'ui';
import { formatNumber as num } from '../lang/index.ts';
import { corridorValues } from './physics.ts';
import { TEXT } from './text.ts';
import type { WidgetProps } from './types.ts';

const T = TEXT.widget;

export function Corridor({ params, value, onChange }: WidgetProps<'qline'>) {
  const { cells, maxRuns, show } = params, values = corridorValues(params, value), size = 700 / cells;
  const label = show === 'numbers' ? `${T.runs(value)}. ${values.map((v) => num(v, 2)).join('; ')}` : `${T.runs(value)}. ${T.litCells(values.filter((v) => v > 0.001).length)}`;
  return (
    <div className="widget">
      <svg viewBox="0 0 800 190" className="stage" role="img" aria-label={label}>
        {Array.from({ length: cells }, (_, i) => {
          const q = values[i], x = 50 + i * size;
          return (
            <g key={i}>
              <rect x={x + 5} y="35" width={size - 10} height="105" rx="16" fill="var(--track)" />
              {q !== undefined && <rect x={x + 5} y="35" width={size - 10} height="105" rx="16" fill="var(--star)" opacity={Math.min(1, q > 0 ? 0.12 + q * 0.88 : 0)} />}
              {q === undefined ? <text x={x + size / 2} y="106" textAnchor="middle" fontSize="52" fill="var(--star)">★</text>
                : show === 'numbers' && <text x={x + size / 2} y="96" textAnchor="middle" className="cell" data-lit={q > 0.45 || undefined}>{num(q, 2)}</text>}
            </g>
          );
        })}
        <text x={50 + size / 2} y="172" textAnchor="middle" className="caption">{T.startCell}</text>
      </svg>
      <Slider label={T.runsLabel} valueText={label} min={0} max={maxRuns} step={1} value={value} onChange={onChange} />
      <div className="readout"><span>{T.runs(value)}</span></div>
    </div>
  );
}
