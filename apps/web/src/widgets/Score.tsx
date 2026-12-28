import { Slider } from 'ui';
import { formatNumber as num } from '../lang/index.ts';
import { scoreOf, winnersOf } from './physics.ts';
import { TEXT } from './text.ts';
import type { WidgetProps } from './types.ts';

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
