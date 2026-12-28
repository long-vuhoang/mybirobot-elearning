import { MOST_STEPS } from 'lab2d';
import { TEXT } from './text.ts';
import type { Env, SeedResult } from './training.ts';

/** Mười vòng tròn nhỏ của seed đầu. Con lắc: vị trí cuối của mỗi lần thử. Xe đẩy: giữ được bao nhiêu phần của 500 bước. */
export function Trials({ env, result, torque }: { env: Env; result: SeedResult | null; /** Có hiện mô-men không. */ torque: boolean }) {
  const title = !result ? TEXT.trials : result.env === 'pendulum' ? TEXT.trialsStood(result.wins) : TEXT.trialsHeld(result.steps);
  return (
    <div className="lab-trials">
      <div><strong>{title}</strong>{torque && result?.env === 'pendulum' && <span>{TEXT.meanTorque(result.meanTorque)}</span>}</div>
      <div className="lab-dials" role="img" aria-label={title}>
        {Array.from({ length: 10 }, (_, i) => {
          if (env === 'cartpole') {
            const steps = result?.env === 'cartpole' ? result.trials[i]!.length : null;
            return <svg key={i} viewBox="0 0 48 48" data-stood={steps === null ? undefined : steps >= MOST_STEPS} aria-hidden="true"><circle cx="24" cy="24" r="21" className="lab-dial" />{steps !== null && <circle cx="24" cy="24" r="13" className="lab-held" pathLength="1" strokeDasharray={`${(steps / MOST_STEPS).toFixed(3)} 1`} transform="rotate(-90 24 24)" />}</svg>;
          }
          const trial = result?.env === 'pendulum' ? result.trials[i] : undefined, angle = trial ? trial.path.at(-1)![0] : Math.PI, x = 24 - 14 * Math.sin(angle), y = 24 - 14 * Math.cos(angle);
          return <svg key={i} viewBox="0 0 48 48" data-stood={trial?.stood} aria-hidden="true"><circle cx="24" cy="24" r="21" className="lab-dial" /><path d={`M24 24L${x.toFixed(1)} ${y.toFixed(1)}`} /><circle cx={x} cy={y} r="4.5" className="lab-tip" /></svg>;
        })}
      </div>
    </div>
  );
}
