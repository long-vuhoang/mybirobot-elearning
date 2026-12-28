import type { Trial } from 'lab2d';
import { TEXT } from './text.ts';

/** Mười vòng tròn nhỏ, mỗi vòng là vị trí cuối của một lần thử. */
export function Trials({ trials, torque }: { trials: Trial[] | null; torque: number | null }) {
  const title = trials ? TEXT.trialsStood(trials.filter(({ stood }) => stood).length) : TEXT.trials;
  return (
    <div className="lab-trials">
      <div><strong>{title}</strong>{torque !== null && <span>{TEXT.meanTorque(torque)}</span>}</div>
      <div className="lab-dials" role="img" aria-label={title}>
        {Array.from({ length: 10 }, (_, i) => {
          const trial = trials?.[i], angle = trial ? trial.path.at(-1)![0] : Math.PI, x = 24 + 14 * Math.sin(angle), y = 24 - 14 * Math.cos(angle);
          return <svg key={i} viewBox="0 0 48 48" data-stood={trial?.stood} aria-hidden="true"><circle cx="24" cy="24" r="21" className="lab-dial" /><path d={`M24 24L${x.toFixed(1)} ${y.toFixed(1)}`} /><circle cx={x} cy={y} r="4.5" className="lab-tip" /></svg>;
        })}
      </div>
    </div>
  );
}
