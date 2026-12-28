/** Hỏi máy chủ xem bài nộp đã chấm xong chưa. Không gắn với màn nào: học sinh rời màn Kết quả rồi thì sao và XP vẫn tự cập nhật. */
import type { Submission } from 'contracts';
import { type ApiFailure, Unreachable } from './api.ts';

/** Hỏi sau 2, 5 rồi 10 giây như docs/02. Lâu hơn thì mười giây một lần, quá hai phút thì mỗi phút một lần, vì máy chấm có thể đang tắt. */
const NEXT: readonly (readonly [until: number, wait: number])[] = [[2000, 2000], [5000, 3000], [10_000, 5000], [120_000, 10_000]];
const LONG_MS = 60_000;
/** Hỏi lần kế tiếp sau bao lâu, khi đã chờ được waited. */
export const pauseAfter = (waited: number): number => NEXT.find(([until]) => waited < until)?.[1] ?? LONG_MS;

export interface WatchOptions {
  ask(id: string): Promise<Submission>;
  /** Đã có kết quả cuối. Chờ xong việc này mới coi là xong. */
  onSettled(submission: Submission): Promise<void> | void;
  /** Máy chủ không còn biết bài nộp này, hoặc đã đổi học sinh. */
  onLost(id: string): void;
}
export interface Watch { start(submission: Submission): void; /** Đổi học sinh thì thôi hỏi hết. */ stopAll(): void }

export function createWatch({ ask, onSettled, onLost }: WatchOptions): Watch {
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const wait = (id: string, waited: number): void => {
    const pause = pauseAfter(waited);
    timers.set(id, setTimeout(async () => {
      const mine = timers.get(id);
      let answer: Submission | null = null;
      try { answer = await ask(id); } catch (error) {
        // Mất mạng thì hỏi lại sau. Lỗi khác thì hỏi nữa cũng vậy.
        if (!(error instanceof Unreachable) && (error as ApiFailure).code !== undefined) { if (timers.get(id) === mine) { timers.delete(id); onLost(id); } return; }
      }
      // Trong lúc chờ trả lời thì đã đổi học sinh.
      if (timers.get(id) !== mine) return;
      if (!answer || answer.status === 'provisional') { wait(id, waited + pause); return; }
      timers.delete(id);
      await onSettled(answer);
    }, pause));
  };
  return {
    start(submission) { if (submission.status === 'provisional' && !timers.has(submission.id)) wait(submission.id, 0); },
    stopAll() { for (const timer of timers.values()) clearTimeout(timer); timers.clear(); },
  };
}
