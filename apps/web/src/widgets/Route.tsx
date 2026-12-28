import { walk } from './physics.ts';
import { TEXT } from './text.ts';
import type { WidgetProps } from './types.ts';

const T = TEXT.widget;

export function Route({ params, choice, verdict }: WidgetProps<'route'>) {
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
