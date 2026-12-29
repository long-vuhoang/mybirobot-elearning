/** Worker cho robot đứng, ngã hoặc bước đi bằng mô phỏng thật. Tên tệp phải bắt đầu bằng simulation, xem ARCHITECTURE.md. */
import { type Player, ROBOTS } from 'game-sim';
import { openEngine } from 'game-sim/browser';

export type Ask =
  /** stand: chạy policy đi bộ. limp: thả robot xuống mà không có điện. */
  | { ask: 'run'; how: 'stand' | 'limp' }
  /** Tay cầm: speed là m/s, turn là rad/s. */
  | { ask: 'drive'; speed: number; turn: number }
  | { ask: 'stop' };
export type Tell = { tell: 'ready'; bodies: string[] } | { tell: 'step'; poses: Float32Array } | { tell: 'error'; message: string };

const STEP_MS = 20, MOST_LATE_MS = 60, { stand, outfits: { feet } } = ROBOTS.biped;
const scope = self as unknown as { onmessage: ((event: MessageEvent<Ask>) => void) | null; postMessage(message: Tell, transfer?: Transferable[]): void };
let player: Player | null = null, how: 'stand' | 'limp' | null = null, speed = 0, turn = 0, wantSpeed = 0, wantTurn = 0, last = 0;

function begin(next: 'stand' | 'limp'): void {
  how = next; speed = turn = wantSpeed = wantTurn = 0;
  player?.reset({ height: feet.standHeight + 0.004, quat: [1, 0, 0, 0], joints: stand });
}
async function step(): Promise<void> {
  if (!player || !how) return;
  // Đổi lệnh từ từ: gạt cần hết cỡ một cái mà lệnh nhảy theo thì robot dễ vấp.
  speed += Math.max(-0.02, Math.min(0.015, wantSpeed - speed));
  turn += Math.max(-0.05, Math.min(0.05, wantTurn - turn));
  if (how === 'limp') player.world.step(null); else await player.step([speed, 0, turn]);
  const poses = player.world.poses();
  scope.postMessage({ tell: 'step', poses }, [poses.buffer]);
}
async function loop(): Promise<void> {
  try { await step(); } catch (error) { how = null; scope.postMessage({ tell: 'error', message: String(error) }); }
  last = Math.max(last + STEP_MS, performance.now() - MOST_LATE_MS);
  setTimeout(loop, Math.max(0, last - performance.now()));
}
scope.onmessage = ({ data }) => {
  if (data.ask === 'run') begin(data.how);
  if (data.ask === 'drive') { wantSpeed = data.speed; wantTurn = data.turn; }
  if (data.ask === 'stop') how = null;
};
openEngine().then((engine) => engine.play('walk')).then((opened) => {
  player = opened;
  scope.postMessage({ tell: 'ready', bodies: opened.world.bodies });
  if (how) begin(how);
  void loop();
}, (error: unknown) => scope.postMessage({ tell: 'error', message: String(error) }));
