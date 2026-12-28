import { EPISODES, EPISODES_PER_CHUNK } from 'lab2d';
import { TEXT } from './text.ts';

const POINTS = EPISODES / EPISODES_PER_CHUNK;
const lineOf = (curve: number[]): string => (curve.length ? `M${curve.map((wins, i) => `${(26 + ((i + 1) / POINTS) * 330).toFixed(1)} ${(104 - wins * 9.6).toFixed(1)}`).join('L')}` : '');

/** Đường cong học: cứ 100 lượt tập thì thử 10 lần, đếm số lần đứng vững. */
export function Curve({ curves, episodes }: { curves: number[][]; episodes: number }) {
  return (
    <div className="lab-curve">
      <div><span>{TEXT.curve(curves.length)}</span><span>{TEXT.episodes(episodes)}</span></div>
      <svg viewBox="0 0 360 120" role="img" aria-label={`${TEXT.curve(curves.length)}: ${TEXT.curveLabel(curves)}`}>
        <path d="M26 8H356M26 56H356M26 104H356" stroke="var(--line-strong)" />
        <text x="19" y="12">10</text><text x="19" y="60">5</text><text x="19" y="108">0</text>
        {/* Seed đầu vẽ sau cùng để nằm trên, vì mười lần thử bên trái là của seed này. */}
        {curves.map((curve, i) => <path key={i} d={lineOf(curve)} fill="none" stroke={`var(--series-${i + 1})`} strokeWidth={i ? 2 : 3} strokeLinejoin="round" />).reverse()}
      </svg>
    </div>
  );
}
