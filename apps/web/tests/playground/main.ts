/** Trang trống, chỉ để mở Worker mô phỏng dưới đúng CSP của web. */
import type { Measured } from './simulation-trials.ts';

declare global { interface Window { measured: Promise<Measured> } }
window.measured = new Promise((resolve, reject) => {
  const worker = new Worker(new URL('./simulation-trials.ts', import.meta.url), { type: 'module', name: 'simulation-trials' });
  worker.onmessage = ({ data }: MessageEvent<Measured | string>) => (typeof data === 'string' ? reject(new Error(data)) : resolve(data));
  worker.onerror = ({ message }) => reject(new Error(message));
});
