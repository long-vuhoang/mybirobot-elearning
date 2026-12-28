import type { WidgetProps } from './types.ts';

export function Formula({ params }: WidgetProps<'formula'>) {
  return (
    <div className="formula">
      {params.terms.map(({ symbol, meaning, quantity }, i) => (
        <div key={i} className={meaning ? 'term' : 'operator'} data-quantity={quantity}><strong>{symbol}</strong>{meaning && <span>{meaning}</span>}</div>
      ))}
    </div>
  );
}
