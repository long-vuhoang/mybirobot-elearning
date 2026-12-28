import { DT, type Path, wrap } from 'lab2d';
import { useCallback, useEffect, useRef } from 'react';
import { TEXT } from './text.ts';
import { prefersLessMotion } from './useTraining.ts';

const CENTER = { x: 280, y: 200 }, ARC_RADIUS = 54;
/** Phát lại: chạy 10 giây, giữ 2 giây, ba vòng rồi dừng. */
const HOLD_SECONDS = 2, ROUNDS = 3;
const GOAL = 'M225.2 20.7A187.5 187.5 0 0 1 334.8 20.7';

const turn = (angle: number): string => `rotate(${((angle * 180) / Math.PI).toFixed(1)} ${CENTER.x} ${CENTER.y})`;
/** Cung cam quanh trục: chiều và độ dài cho biết động cơ đang đẩy về đâu, mạnh cỡ nào. */
function arcOf(angle: number, torque: number): string {
  if (!torque) return '';
  const at = (a: number): string => `${(CENTER.x + ARC_RADIUS * Math.cos(a)).toFixed(1)} ${(CENTER.y + ARC_RADIUS * Math.sin(a)).toFixed(1)}`, from = angle - Math.PI / 2;
  return `M${at(from)}A${ARC_RADIUS} ${ARC_RADIUS} 0 0 ${torque > 0 ? 1 : 0} ${at(from + torque * 0.42)}`;
}

/** Con lắc lớn. angle là vị trí đứng yên; có replay thì phát lại lần thử đó. */
export function Stage({ angle, replay }: { angle: number; replay: Path | null }) {
  const arm = useRef<SVGGElement>(null), arc = useRef<SVGPathElement>(null);
  // Phát lại 60 hình mỗi giây nên sửa thẳng vào hình, không vẽ lại cả màn.
  const show = useCallback((at: number, torque: number) => { arm.current?.setAttribute('transform', turn(at)); arc.current?.setAttribute('d', arcOf(at, torque)); }, []);
  useEffect(() => {
    if (!replay) { show(angle, 0); return; }
    const last = replay.at(-1)!, seconds = replay.length * DT;
    if (prefersLessMotion()) { show(last[0], last[2]); return; }
    let frame = 0, began: number | undefined;
    const draw = (now: number): void => {
      began ??= now;
      const elapsed = (now - began) / 1000;
      if (elapsed >= (seconds + HOLD_SECONDS) * ROUNDS) { show(last[0], last[2]); return; }
      const position = Math.min(replay.length - 1, (elapsed % (seconds + HOLD_SECONDS)) / DT), i = Math.min(replay.length - 2, Math.floor(position)), [from, , torque] = replay[i]!;
      show(from + wrap(replay[i + 1]![0] - from) * (position - i), torque);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [angle, replay, show]);
  const resting = replay ? replay.at(-1)![0] : angle;
  return (
    <svg viewBox="0 0 560 396" className="lab-pendulum" role="img" aria-label={TEXT.stageAt(Math.abs((resting * 180) / Math.PI))}>
      <path d={`M${CENTER.x} ${CENTER.y}L${GOAL.slice(1)}Z`} fill="var(--ok-bg)" />
      <path d={GOAL} fill="none" stroke="var(--ok-text)" strokeWidth="3" strokeDasharray="7 7" />
      <text x="350" y="30" fill="var(--ok-text)">{TEXT.goal}</text>
      <g ref={arm}>
        <path d="M267 200L272 52H288L293 200Z" fill="var(--robot-link)" />
        <path d="M280 160V80" stroke="var(--robot-detail)" strokeWidth="3" strokeLinecap="round" />
        <circle cx="280" cy="48" r="26" fill="var(--force)" />
      </g>
      <circle cx={CENTER.x} cy={CENTER.y} r="38" fill="var(--robot-motor)" />
      <circle cx={CENTER.x} cy={CENTER.y} r="22" fill="none" stroke="var(--robot-detail)" strokeWidth="5" />
      <circle cx={CENTER.x} cy={CENTER.y} r="7" fill="var(--robot-detail)" />
      <path ref={arc} fill="none" stroke="var(--force)" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}
