import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lab2dPayload, Problem } from './reward.ts';
import type { Order, Report } from './student-training.worker.ts';
import type { Outcome, Progress } from './training.ts';

/** Worker im lặng quá lâu là hàm của học sinh không dừng. */
const SILENCE_MS = 2000;
/** 30 khối, mỗi khối nghỉ chừng này thì cả quá trình khoảng 1,4 giây. */
const PACE_MS = 45;

export type Training =
  | { status: 'idle' }
  | { status: 'busy'; progress: Progress | null }
  | { status: 'done'; payload: Lab2dPayload; progress: Progress; outcome: Outcome }
  | { status: 'failed'; payload: Lab2dPayload; problem: Problem };

export const prefersLessMotion = (): boolean => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Mỗi lần huấn luyện dùng một Worker mới. Bấm lại, rời màn, xong hoặc hỏng thì tắt Worker. */
export function useTraining(seeds: number[], onDone: (outcome: Outcome) => void): [Training, (payload: Lab2dPayload) => void] {
  const [training, setTraining] = useState<Training>({ status: 'idle' }), stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  const train = useCallback((payload: Lab2dPayload) => {
    stop.current?.();
    const worker = new Worker(new URL('./student-training.worker.ts', import.meta.url), { type: 'module' });
    let silence: ReturnType<typeof setTimeout> | undefined, started = false, latest: Progress | null = null;
    const end = (next?: Training): void => { clearTimeout(silence); worker.terminate(); stop.current = null; if (next) setTraining(next); };
    const fail = (problem: Problem): void => end({ status: 'failed', payload, problem });
    const listen = (): void => { clearTimeout(silence); silence = setTimeout(() => fail({ reason: 'stuck' }), SILENCE_MS); };
    stop.current = () => end();
    setTraining({ status: 'busy', progress: null });
    worker.addEventListener('message', ({ data }: MessageEvent<Report>) => {
      // Chỉ đếm giờ khi code học sinh đã bắt đầu chạy, để mạng chậm không bị báo nhầm là lặp vô tận.
      listen();
      if (data.kind === 'ready') { started = true; worker.postMessage({ payload, seeds, paceMs: prefersLessMotion() ? 0 : PACE_MS } satisfies Order); }
      else if (data.kind === 'progress') { latest = data.progress; setTraining({ status: 'busy', progress: latest }); }
      else if (data.kind === 'failed') fail(data.problem);
      else if (latest) { end({ status: 'done', payload, progress: latest, outcome: data.outcome }); onDone(data.outcome); }
    });
    // Sau khi đã chạy, lỗi lẻ như một promise hỏng trong code học sinh không ảnh hưởng tới việc học của con lắc.
    worker.addEventListener('error', (event) => { event.preventDefault(); if (!started) fail({ reason: 'unloaded' }); });
  }, [seeds, onDone]);
  return [training, train];
}
