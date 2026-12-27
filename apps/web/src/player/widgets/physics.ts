/** Phép tính của các hình tương tác. Hàm thuần, để kiểm thử được và để đáp án trong bài tính lại được. */
import type { RouteStep, Widget } from 'contracts';

type Of<T extends Widget['type']> = Extract<Widget, { type: T }>;

/** Quán tính của khớp mẫu (kg·m²). Với Kp = 80 thì Kd = 4 là vừa đủ để không vọt quá đích. */
const INERTIA = 0.05;
export interface Response { curve: [seconds: number, degrees: number][]; overshoot: number; error: number }
/** Khớp lò xo và giảm chấn, bắt đầu ở 0°, chạy một giây. */
export function springResponse({ adjust, fixed, targetDeg, loadNm }: Of<'spring'>, value: number): Response {
  const [kp, kd] = adjust === 'kp' ? [value, fixed] : [fixed, value], target = (targetDeg * Math.PI) / 180, dt = 0.0005;
  const curve: Response['curve'] = [];
  let angle = 0, speed = 0, peak = 0;
  for (let i = 0; i <= 2000; i++) {
    if (i % 20 === 0) curve.push([i * dt, (angle * 180) / Math.PI]);
    speed += ((kp * (target - angle) - kd * speed - loadNm) / INERTIA) * dt;
    angle += speed * dt;
    peak = Math.max(peak, angle);
  }
  return { curve, overshoot: Math.max(0, (peak * 180) / Math.PI - targetDeg), error: targetDeg - (angle * 180) / Math.PI };
}

export const scoreOf = ({ terms, adjust }: Of<'score'>, values: number[], weight: number): number =>
  terms.reduce((sum, term, i) => sum + (term.penalty ? -1 : 1) * (i === adjust ? weight : term.weight) * (values[i] ?? 0), 0);

/** Các hàng có tổng cao nhất, tính cả bằng điểm. */
export function winnersOf(params: Of<'score'>, weight: number): number[] {
  const totals = params.rows.map((row) => scoreOf(params, row.values, weight)), best = Math.max(...totals);
  return totals.flatMap((total, i) => (best - total < 1e-9 ? [i] : []));
}

/** Giá trị "đi tới" của từng ô sau n lượt đi từ đầu tới cuối hành lang. Tới ngôi sao thì được 1 điểm. */
export function corridorValues({ cells, alpha, gamma }: Of<'qline'>, runs: number): number[] {
  const q = Array<number>(cells - 1).fill(0);
  for (let run = 0; run < runs; run++) for (let s = 0; s < q.length; s++) q[s]! += alpha * ((s === q.length - 1 ? 1 : gamma * q[s + 1]!) - q[s]!);
  return q;
}

/** Robot đứng ở (0, 0), nhìn sang phải. Chưa khởi động thì đứng yên. */
export function walk(program: RouteStep[]): { x: number; y: number }[] {
  const path = [{ x: 0, y: 0 }];
  let heading = 0;
  if (program[0] !== 'start') return path;
  for (const step of program) {
    const { x, y } = path.at(-1)!;
    if (step === 'left') heading = (heading + 1) % 4;
    if (step === 'right') heading = (heading + 3) % 4;
    if (step === 'forward') path.push({ x: x + [1, 0, -1, 0][heading]!, y: y + [0, 1, 0, -1][heading]! });
  }
  return path;
}

export function relationOf({ output: { factor, power, base } }: Of<'relation'>, x: number): number {
  return factor * (base === undefined ? x ** power : base ** (x ** power));
}
