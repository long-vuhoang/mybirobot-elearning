import { MOST_STEPS } from 'lab2d';
import { TEXT } from './text.ts';
import type { Env, Shown } from './training.ts';

const LEFT = 30, WIDTH = 226, TOP = 8, BOTTOM = 104;
const lineOf = (curve: Shown[], heightOf: (round: Shown) => number): string => (curve.length ? `M${curve.map((round) => `${(LEFT + round.share * WIDTH).toFixed(1)} ${(BOTTOM - heightOf(round) * (BOTTOM - TOP)).toFixed(1)}`).join('L')}` : '');
/** Seed đầu vẽ sau cùng để nằm trên, vì mười lần thử bên trái là của seed này. */
const Lines = ({ curves, heightOf }: { curves: Shown[][]; heightOf(round: Shown): number }) => curves.map((curve, i) => <path key={i} d={lineOf(curve, heightOf)} fill="none" stroke={`var(--series-${i + 1})`} strokeWidth={i ? 2 : 3} strokeLinejoin="round" />).reverse();

/** Đường cong học: sau mỗi đợt thì thử 10 lần. Con lắc đếm số lần đứng vững, xe đẩy lấy số bước trung bình. */
export function Curve({ env, curves }: { env: Env; curves: Shown[][] }) {
  const most = env === 'pendulum' ? 10 : MOST_STEPS, title = TEXT.curve[env];
  return (
    <div className="lab-curve">
      <div><span>{title}</span><span>{TEXT.games(curves[0]?.at(-1)?.games ?? 0)}</span></div>
      <svg viewBox="0 0 260 112" role="img" aria-label={`${title}: ${TEXT.curveLabel(curves.map((curve) => curve.map(({ score }) => score)), most)}`}>
        <path d={`M${LEFT} 8H256M${LEFT} 56H256M${LEFT} 104H256`} stroke="var(--line-strong)" />
        {[most, most / 2, 0].map((value, i) => <text key={value} x={LEFT - 6} y={12 + i * 48}>{value}</text>)}
        <Lines curves={curves} heightOf={({ score }) => score / most} />
      </svg>
    </div>
  );
}

/** Đường sai số của mạng. Con số tùy hàm phần thưởng nên chỉ xem hình dạng, không ghi vạch. */
export function LossCurve({ curves }: { curves: Shown[][] }) {
  const most = curves.flat().reduce((highest, { loss }) => Math.max(highest, loss), 0) || 1;
  return (
    <div className="lab-curve">
      <div><span>{TEXT.loss}</span><span>{TEXT.seeds(curves.length)}</span></div>
      <svg viewBox="0 0 260 112" role="img" aria-label={TEXT.lossLabel(curves[0]?.map(({ loss }) => loss) ?? [])}>
        <path d={`M${LEFT} 8V104H256`} fill="none" stroke="var(--line-strong)" />
        <text x={LEFT - 6} y="108">0</text>
        <Lines curves={curves} heightOf={({ loss }) => loss / most} />
      </svg>
    </div>
  );
}
