/** Đồ thị vận tốc tiến: lệnh so với robot thật. Hàm thuần trên bản ghi của SDK. */
import type { RecordingSample } from 'mybirobot-sdk';

export interface Point { time: number; command: number; real: number }
/** Số điểm vẽ. Bản ghi có 50 mẫu mỗi giây và rung theo từng bước chân, nên lấy trung bình từng đoạn. */
const POINTS = 110;

export function velocityCurve(recording: readonly RecordingSample[], points = POINTS): Point[] {
  const size = Math.max(1, Math.ceil(recording.length / points)), curve: Point[] = [];
  for (let i = 0; i < recording.length; i += size) {
    const part = recording.slice(i, i + size), mean = (of: (sample: RecordingSample) => number): number => part.reduce((sum, sample) => sum + of(sample), 0) / part.length;
    curve.push({ time: part.at(-1)!.time, command: mean((s) => s.commandVx), real: mean((s) => s.vx) });
  }
  return curve;
}

export interface DeadZone { from: number; to: number; command: number }
/** Lệnh nhỏ hơn mức này thì robot gần như không bước, xem docs/known-risks.md của SDK. */
const SMALL_COMMAND = 0.25, MIN_SECONDS = 2, REACHED = 0.8;

/** Đoạn cuối mà lệnh vẫn bảo đi, nhưng quá nhỏ nên robot đi không tới. null nếu không có. */
export function deadZoneOf(recording: readonly RecordingSample[]): DeadZone | null {
  let end = recording.length;
  while (end > 0 && recording[end - 1]!.commandVx <= 0) end--;
  let start = end;
  while (start > 0 && recording[start - 1]!.commandVx > 0 && recording[start - 1]!.commandVx <= SMALL_COMMAND) start--;
  const part = recording.slice(start, end), first = part[0], last = part.at(-1);
  if (!first || !last || last.time - first.time < MIN_SECONDS) return null;
  const total = (of: (sample: RecordingSample) => number): number => part.reduce((sum, sample) => sum + of(sample), 0);
  return total((s) => s.vx) < REACHED * total((s) => s.commandVx) ? { from: first.time, to: last.time, command: last.commandVx } : null;
}
