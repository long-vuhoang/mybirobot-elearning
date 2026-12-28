/** Hình con lắc và xe đẩy, vẽ lại theo render() của Gymnasium: cùng khung, tỉ lệ, màu và chiều quay. */
import { CARTPOLE_DT, PENDULUM_DT, wrap } from 'lab2d';
import { useCallback, useEffect, useRef } from 'react';
import { TEXT } from './text.ts';
import type { Env, Play } from 'grading/lab2d';
import { prefersLessMotion } from './useTraining.ts';

/** Phát lại lần thử: đúng tốc độ thật, giữ 2 giây, ba vòng rồi dừng. Chơi thử lúc đang học thì nhanh gấp mười, một lần. */
const HOLD_SECONDS = 2, ROUNDS = 3, PREVIEW_SPEED = 10;
const degrees = (radians: number): number => (radians * 180) / Math.PI;

/** Con lắc: khung 500 điểm rộng 4,4 mét, trục ở giữa. */
const METER = 500 / 4.4, PIVOT = 250, ROD = METER, ROD_HALF = METER / 10;
/** Mũi tên mô-men là vòng cung ba phần tư, cạnh bằng |mô-men| ÷ 2 mét. Vẽ trong ô vuông cạnh 1 rồi phóng to. */
const ARROW = 'M0 -.48A.47 .47 0 1 1 -.47 0', HEAD = 'M-.47 -.15L-.4 .04L-.47 0L-.54 .04Z';
/** Xe đẩy: khung 600 × 400 rộng 4,8 mét, ray cách đáy 100 điểm. */
const CART_METER = 600 / 4.8, RAIL = 300, AXLE = RAIL - 7.5;

/** Hai số vẽ được tại một thời điểm: con lắc là góc và mô-men, xe đẩy là vị trí và góc gậy. */
type Pose = readonly [number, number];
const restOf = (env: Env): Pose => (env === 'pendulum' ? [Math.PI, 0] : [0, 0]);
function poseAt({ env, path }: Play, position: number): Pose {
  const i = Math.max(0, Math.min(path.length - 2, Math.floor(position))), share = Math.min(1, position - i);
  if (path.length < 2) return path[0] ? [path[0][0], env === 'pendulum' ? path[0][2] : path[0][1]] : restOf(env);
  const [a, b, c] = path[i]!, [nextA, nextB] = path[i + 1]!;
  return env === 'pendulum' ? [a + wrap(nextA - a) * share, c] : [a + (nextA - a) * share, b + (nextB - b) * share];
}

export function Stage({ env, play, preview, caption }: { env: Env; play: Play | null; /** Đang là lần chơi thử lúc học. */ preview: boolean; caption: string | null }) {
  const body = useRef<SVGGElement>(null), extra = useRef<SVGGElement>(null);
  // Phát 60 hình mỗi giây nên sửa thẳng vào hình, không vẽ lại cả màn.
  const show = useCallback(([a, b]: Pose) => {
    if (env === 'pendulum') {
      // Góc dương quay ngược chiều kim đồng hồ, như Gymnasium.
      body.current?.setAttribute('transform', `rotate(${(-degrees(a)).toFixed(2)} ${PIVOT} ${PIVOT})`);
      const size = (Math.abs(b) / 2) * METER;
      extra.current?.setAttribute('transform', `translate(${PIVOT} ${PIVOT}) scale(${(b > 0 ? -size : size).toFixed(1)} ${size.toFixed(1)})`);
    } else {
      body.current?.setAttribute('transform', `translate(${(300 + a * CART_METER).toFixed(1)} 0)`);
      extra.current?.setAttribute('transform', `rotate(${degrees(b).toFixed(2)} 0 ${AXLE})`);
    }
  }, [env]);
  useEffect(() => {
    if (!play) { show(restOf(env)); return; }
    const dt = env === 'pendulum' ? PENDULUM_DT : CARTPOLE_DT, last = play.path.length - 1, speed = preview ? PREVIEW_SPEED : 1, hold = preview ? 0 : HOLD_SECONDS, rounds = preview ? 1 : ROUNDS, seconds = (last * dt) / speed;
    if (prefersLessMotion()) { show(poseAt(play, last)); return; }
    let frame = 0, began: number | undefined;
    const draw = (now: number): void => {
      began ??= now;
      const elapsed = (now - began) / 1000;
      if (elapsed >= (seconds + hold) * rounds) { show(poseAt(play, last)); return; }
      show(poseAt(play, Math.min(last, ((elapsed % (seconds + hold)) * speed) / dt)));
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [env, play, preview, show]);
  const [a, b] = play ? poseAt(play, play.path.length - 1) : restOf(env);
  return (
    <div className="lab-gym">
      <p><strong className="lab-goal">{TEXT.goal[env]}</strong>{caption && <span>{caption}</span>}</p>
      <div className="lab-canvas">
        {env === 'pendulum' ? (
          <svg viewBox="0 0 500 500" role="img" aria-label={TEXT.stageAt(Math.abs(degrees(wrap(a))))}>
            <g ref={body}><rect x={PIVOT - ROD_HALF} y={PIVOT - ROD - ROD_HALF} width={ROD_HALF * 2} height={ROD + ROD_HALF * 2} rx={ROD_HALF} fill="var(--gym-rod)" /></g>
            <g ref={extra}><path d={ARROW} fill="none" stroke="var(--gym-ink)" strokeWidth=".03" /><path d={HEAD} fill="var(--gym-ink)" /></g>
            <circle cx={PIVOT} cy={PIVOT} r={METER * 0.05} fill="var(--gym-ink)" />
          </svg>
        ) : (
          <svg viewBox="0 0 600 400" role="img" aria-label={TEXT.cartAt(Math.abs(a), Math.abs(degrees(b)))}>
            <g ref={body}>
              <rect x="-25" y={RAIL - 15} width="50" height="30" fill="var(--gym-ink)" />
              <g ref={extra}><rect x="-5" y={AXLE - 120} width="10" height="125" fill="var(--gym-pole)" /></g>
              <circle cx="0" cy={AXLE} r="5" fill="var(--gym-axle)" />
            </g>
            <path d={`M0 ${RAIL}H600`} stroke="var(--gym-ink)" />
          </svg>
        )}
      </div>
    </div>
  );
}
