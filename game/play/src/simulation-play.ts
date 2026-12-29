/** Worker chạy mô phỏng và luật chơi theo thời gian thật. Tên tệp phải bắt đầu bằng simulation, xem ARCHITECTURE.md. */
import { openEngine } from 'game-sim/browser';
import { type GameId, isTuned, type Match, openMatch, Skate, tune, type Tuned } from './rules/index.ts';
import type { Ask, Tell } from './umpire.ts';

const STEP_MS = 20, /** Trễ hơn chừng này thì bỏ, không chạy dồn cho kịp. */ MOST_LATE_MS = 60, /** Trọng tài gọi xong thì robot còn đứng lại thêm chừng này bước. */ WIND_DOWN = 120;
const scope = self as unknown as { onmessage: ((event: MessageEvent<Ask>) => void) | null; postMessage(message: Tell, transfer?: Transferable[]): void };
const engine = openEngine();
let match: Match | null = null, game: GameId | null = null, left = 0, paused = false, wanted: number | null = null, last = 0;

/** Mọi việc đụng tới mô phỏng xếp thành một hàng, nên không bao giờ có hai việc chạy chồng nhau. */
let line: Promise<unknown> = Promise.resolve();
const queue = (work: () => unknown): Promise<unknown> => { line = line.then(work).catch((error: unknown) => { left = 0; scope.postMessage({ tell: 'error', message: String(error) }); }); return line; };
const show = (): void => { const poses = match!.player.world.poses(); scope.postMessage({ tell: 'step', poses, live: match!.live }, [poses.buffer]); };

async function step(): Promise<void> {
  if (!match || !left || paused) return;
  for (const call of await match.tick()) { scope.postMessage({ tell: 'call', call }); if (call.call === 'done') left = WIND_DOWN; }
  if (left < Infinity) left--;
  show();
}
async function loop(): Promise<void> {
  await queue(step);
  last = Math.max(last + STEP_MS, performance.now() - MOST_LATE_MS);
  setTimeout(loop, Math.max(0, last - performance.now()));
}
scope.onmessage = ({ data }) => {
  if (data.ask === 'open') queue(async () => { game = data.game; match = await openMatch(await engine, game); scope.postMessage({ tell: 'ready', bodies: match.player.world.bodies }); show(); });
  if (data.ask === 'go') queue(() => { left = Infinity; });
  if (data.ask === 'again') queue(() => { left = 0; match?.reset(); show(); });
  if (data.ask === 'move') queue(() => match?.move(data.move));
  if (data.ask === 'pace') queue(() => { if (match instanceof Skate) match.pace = data.pace; });
  if (data.ask === 'pause') paused = data.on;
  // Kéo thanh trượt thì gửi tới dồn dập. Chỉ dựng cảnh cho mức mới nhất.
  if (data.ask === 'tune') { wanted = data.setting; queue(async () => { if (wanted === null || !match || !game || !isTuned(game)) return; const setting = wanted; wanted = null; await tune(await engine, game, match as Tuned, setting); show(); }); }
};
void loop();
