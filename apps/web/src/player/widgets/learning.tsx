/** Hình về ra lệnh và học: bảng chấm điểm, hành lang Q-learning, đường đi trên lưới, quan hệ hai đại lượng. */
import { Slider, type Verdict } from 'ui';
import { formatNumber as num, TEXT } from '../../text.ts';
import { corridorValues, relationOf, scoreOf, walk, winnersOf } from './physics.ts';
import type { ChoiceWidgetProps, WidgetProps } from './types.ts';

const T = TEXT.widget;

export function Score({ params, value, onChange }: WidgetProps<'score'>) {
  const { terms, rows, adjust, min, max, step } = params, winners = winnersOf(params, value), term = terms[adjust]!;
  const weightOf = (i: number): number => (i === adjust ? value : terms[i]!.weight), name = term.penalty ? T.penaltyFor(term.label) : T.rewardFor(term.label);
  const label = `${name} ${num(value, 2)}. ${T.highest}: ${winners.map((i) => rows[i]!.label).join(', ')}`;
  return (
    <div className="widget">
      <div className="score-scroll"><table className="score">
        <thead><tr><th scope="col">{T.way}</th>{terms.map((t, i) => <th key={t.label} scope="col" data-adjust={i === adjust || undefined}>{t.label}<small>{t.penalty ? '−' : '×'} {num(weightOf(i), 3)}</small></th>)}<th scope="col">{T.total}</th></tr></thead>
        <tbody>{rows.map((row, r) => (
          <tr key={row.label} data-best={winners.includes(r) || undefined}><th scope="row">{row.label}</th>{row.values.map((v, i) => <td key={i}>{num(v, 2)}</td>)}<td><strong>{num(scoreOf(params, row.values, value), 2)}</strong>{winners.includes(r) && <span role="img" aria-label={T.highest}>★</span>}</td></tr>
        ))}</tbody>
      </table></div>
      <Slider label={name} valueText={label} min={min} max={max} step={step} value={value} onChange={onChange} />
      <div className="readout"><span>{name}</span><span>{num(value, 2)}</span></div>
    </div>
  );
}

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

export function Route({ params, choice, verdict }: Pick<ChoiceWidgetProps<'route'>, 'params' | 'choice'> & { verdict: Verdict }) {
  const { goal, programs } = params, routes = programs.map(walk), all = [...routes.flat(), goal, { x: 3, y: 1 }];
  const [x0, x1, y0, y1] = [Math.min(...all.map((p) => p.x)), Math.max(...all.map((p) => p.x)), Math.min(...all.map((p) => p.y)), Math.max(...all.map((p) => p.y))];
  const cell = 72, at = (p: { x: number; y: number }): { x: number; y: number } => ({ x: (p.x - x0 + 0.5) * cell, y: (y1 - p.y + 0.5) * cell });
  const route = verdict && choice !== null ? routes[choice] : undefined, start = at({ x: 0, y: 0 }), flag = at(goal), end = route && at(route.at(-1)!);
  return (
    <svg viewBox={`-8 -8 ${(x1 - x0 + 1) * cell + 16} ${(y1 - y0 + 1) * cell + 16}`} className="stage route" role="img" aria-label={T.routeAt(goal.x, goal.y)}>
      {Array.from({ length: (x1 - x0 + 1) * (y1 - y0 + 1) }, (_, i) => <rect key={i} x={(i % (x1 - x0 + 1)) * cell + 3} y={Math.floor(i / (x1 - x0 + 1)) * cell + 3} width={cell - 6} height={cell - 6} rx="12" fill="var(--track)" />)}
      <path d={`M${flag.x - 9} ${flag.y + 24}V${flag.y - 24}l28 11-28 11`} fill="var(--force)" stroke="var(--force)" strokeWidth="5" strokeLinejoin="round" />
      {route && route.length > 1 && <path className="route-line" pathLength="1" d={`M${route.map((p) => { const q = at(p); return `${q.x} ${q.y}`; }).join('L')}`} fill="none" stroke="var(--hue-route)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />}
      <g transform={`translate(${start.x} ${start.y})`}><circle r="20" fill="var(--robot-link)" /><path d="M-4-9 8 0-4 9" fill="none" stroke="var(--robot-detail)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></g>
      {end && <circle cx={end.x} cy={end.y} r="11" fill="var(--hue-route)" />}
    </svg>
  );
}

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
