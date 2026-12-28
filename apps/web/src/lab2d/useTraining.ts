import { ROUNDS } from 'lab2d';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Env, Lab2dPayload, Outcome, Play, SeedResult, Shown } from 'grading/lab2d';
import type { Problem } from './draft.ts';
import { readReport } from './report.ts';
import type { Order } from './student-training.worker.ts';

/** Worker im lặng quá lâu là hàm của học sinh không dừng. */
const SILENCE_MS = 2000;
/** Hiện dần 30 đợt trong khoảng 10 giây. Máy train xong sớm hơn thì vẫn phát nốt, để thấy nó giỏi dần. */
const ROUND_MS = 10_000 / ROUNDS;
/** Cứ chừng này đợt thì phát một lần chơi thử. */
const PLAY_EVERY = 3;

/** Phần đã hiện ra: đường cong của từng seed, và lần chơi thử đang phát. */
export interface Progress { curves: Shown[][]; play: Play | null }
export type Training =
  | { status: 'idle' }
  | { status: 'busy'; progress: Progress }
  | { status: 'done'; payload: Lab2dPayload; progress: Progress; outcome: Outcome }
  | { status: 'failed'; payload: Lab2dPayload; problem: Problem };

export const prefersLessMotion = (): boolean => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Mỗi seed một Worker, chạy song song. Bấm lại, bấm Dừng, rời màn, xong hoặc hỏng thì tắt hết. */
export function useTraining(env: Env, seeds: readonly number[], onDone: (outcome: Outcome) => void): { training: Training; train(payload: Lab2dPayload): void; stop(): void } {
  const [training, setTraining] = useState<Training>({ status: 'idle' }), close = useRef<(() => void) | null>(null);
  useEffect(() => () => close.current?.(), []);
  const stop = useCallback(() => { close.current?.(); setTraining({ status: 'idle' }); }, []);
  const train = useCallback((payload: Lab2dPayload) => {
    close.current?.();
    const arrived: Shown[][] = seeds.map(() => []), results: (SeedResult | undefined)[] = seeds.map(() => undefined), quick = prefersLessMotion();
    let shown = 0, play: Play | null = null, clock: ReturnType<typeof setTimeout> | undefined;
    const endings: (() => void)[] = [];
    const end = (next?: Training): void => { clearTimeout(clock); for (const stopWorker of endings) stopWorker(); close.current = null; if (next) setTraining(next); };
    const fail = (problem: Problem): void => end({ status: 'failed', payload, problem });
    // Các seed học nhanh chậm khác nhau. Seed đầu dẫn nhịp, seed khác hiện tới cùng chỗ đó.
    const progress = (): Progress => { const reached = arrived[0]![shown - 1]?.share ?? 0; return { play, curves: arrived.map((rounds) => rounds.filter(({ share }) => share <= reached)) }; };
    const finish = (): void => {
      if (!results.every((result) => result !== undefined)) return;
      const outcome = results as Outcome;
      end({ status: 'done', payload, outcome, progress: { play: null, curves: arrived } });
      onDone(outcome);
    };
    const tick = (): void => {
      if (shown < arrived[0]!.length) {
        shown++;
        if (shown % PLAY_EVERY === 0) play = arrived[0]![shown - 1]!.play;
        setTraining({ status: 'busy', progress: progress() });
      } else if (results[0]) finish();
      if (close.current === mine) clock = setTimeout(tick, ROUND_MS);
    };
    const mine = (): void => end();
    close.current = mine;
    setTraining({ status: 'busy', progress: progress() });

    seeds.forEach((seed, k) => {
      const worker = new Worker(new URL('./student-training.worker.ts', import.meta.url), { type: 'module' });
      let silence: ReturnType<typeof setTimeout> | undefined, started = false;
      const stopWorker = (): void => { clearTimeout(silence); worker.terminate(); };
      endings.push(stopWorker);
      worker.addEventListener('message', ({ data: raw }: MessageEvent<unknown>) => {
        const data = readReport(raw, env);
        // Chỉ đếm giờ khi code học sinh đã bắt đầu chạy, để mạng chậm không bị báo nhầm là lặp vô tận.
        clearTimeout(silence);
        silence = setTimeout(() => fail({ reason: 'stuck' }), SILENCE_MS);
        if (!data) { fail({ reason: 'strange' }); return; }
        if (data.kind === 'ready') { started = true; worker.postMessage({ env, payload, seed } satisfies Order); }
        else if (data.kind === 'round') { arrived[k]!.push(data.round); if (quick && k === 0) { shown = arrived[0]!.length; setTraining({ status: 'busy', progress: progress() }); } }
        else if (data.kind === 'failed') fail(data.problem);
        else if (data.kind === 'done') { results[k] = data.result; stopWorker(); if (quick) finish(); }
      });
      // Sau khi đã chạy, lỗi lẻ như một promise hỏng trong code học sinh không ảnh hưởng tới việc học.
      worker.addEventListener('error', (event) => { event.preventDefault(); if (!started) fail({ reason: 'unloaded' }); });
    });
    if (!quick) clock = setTimeout(tick, ROUND_MS);
  }, [env, seeds, onDone]);
  return { training, train, stop };
}
