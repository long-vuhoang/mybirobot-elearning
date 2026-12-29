/** Worker cho robot treo trên giá, rơi xuống, đứng, ngã, bước đi, rồi được nhấc lên giá. Tên tệp phải bắt đầu bằng simulation, xem ARCHITECTURE.md. */
import { type Player, ROBOTS } from 'game-sim';
import { openEngine } from 'game-sim/browser';

export type Ask =
  /** Về giá ngay, không diễn. */
  | { ask: 'hang' }
  /** Có điện khi còn trên giá: chân từ duỗi thẳng khuỵu xuống tư thế đứng. */
  | { ask: 'bend' }
  /** Thả khỏi giá. stand: policy giữ thăng bằng. limp: không có điện, rơi mềm. */
  | { ask: 'run'; how: 'stand' | 'limp' }
  /** Tay cầm: speed là m/s, turn là rad/s, side là m/s sang trái. */
  | { ask: 'drive'; speed: number; turn: number; side: number }
  /** Nhấc robot từ chỗ đang nằm lên giá. Xong thì báo hung. */
  | { ask: 'lift' };
export type Tell =
  | { tell: 'ready'; bodies: string[]; /** Chỗ của từng thân khi treo trên giá, chân duỗi thẳng. */ hang: Float32Array }
  /** moved: robot được dời về gần gốc bao nhiêu mét ở bước này. Mặt sàn lặp lại từng ô nên dời chẵn ô thì mắt không thấy. */
  | { tell: 'step'; poses: Float32Array; moved?: readonly [number, number] }
  | { tell: 'hung' }
  | { tell: 'error'; message: string };

/** Một ô gạch trên sàn, mét. Khung 3D vẽ theo số này. */
export const TILE = 0.25;
/** Bàn chân treo cách sàn chừng này. Đo rồi: rơi từ đây xuống, policy vẫn đứng vững. */
const GAP = 0.06;
/** Đi ngang chậm hơn mức này thì policy đứng tại chỗ. */
const LEAST_SIDE = 0.3;
const STEP_MS = 20, MOST_LATE_MS = 60, BEND_STEPS = 18, LIFT_STEPS = 42;
const { stand } = ROBOTS.biped, straight = stand.map(() => 0);
/** Mất điện thì gối mềm ra trước. Thả lúc chân thẳng tuyệt đối thì robot chống như cây gậy rồi lộn nhào, trông không thật. */
const SOFT = straight.map((_, i) => (i % 5 === 3 ? -0.08 : 0));
const scope = self as unknown as { onmessage: ((event: MessageEvent<Ask>) => void) | null; postMessage(message: Tell, transfer?: Transferable[]): void };
type Mode = 'still' | 'bend' | 'stand' | 'limp' | 'lift';
let player: Player | null = null, mode: Mode = 'still', tick = 0, height = 0, speed = 0, turn = 0, side = 0, wantSpeed = 0, wantTurn = 0, wantSide = 0, last = 0;
let from: { at: number[]; quat: number[]; joints: number[] } = { at: [0, 0, 0], quat: [1, 0, 0, 0], joints: straight }, moved: [number, number] | undefined;

const ease = (share: number): number => share * share * (3 - 2 * share), mix = (a: readonly number[], b: readonly number[], share: number): number[] => a.map((one, i) => one + (b[i]! - one) * share);
const pose = (z: number, quat: readonly number[], joints: readonly number[], xy: readonly [number, number] = [0, 0]): void => player!.reset({ height: z, quat, joints, xy });
const show = (): void => { const poses = player!.world.poses(); scope.postMessage({ tell: 'step', poses, moved }, [poses.buffer]); moved = undefined; };

function begin(next: Mode): void {
  if (!player) return;
  const { world } = player;
  tick = 0; speed = turn = side = wantSpeed = wantTurn = wantSide = 0;
  if (next === 'limp') pose(height, [1, 0, 0, 0], SOFT);
  if (next === 'still') { pose(height, [1, 0, 0, 0], straight); show(); }
  if (next === 'lift') {
    const [x, y, z] = world.position, away: [number, number] = [Math.round(x / TILE) * TILE, Math.round(y / TILE) * TILE], quat = [...world.data.qpos.slice(3, 7)] as number[];
    moved = away;
    // Hai số đối nhau chỉ cùng một hướng. Chọn số gần hướng đích, để robot không quay một vòng thừa.
    from = { at: [x - away[0], y - away[1], z], quat: quat[0]! < 0 ? quat.map((one) => -one) : quat, joints: world.sense().joints };
  }
  mode = next;
}
async function step(): Promise<void> {
  if (!player || mode === 'still') return;
  tick++;
  if (mode === 'bend') { pose(height, [1, 0, 0, 0], mix(straight, stand, ease(Math.min(1, tick / BEND_STEPS)))); if (tick > BEND_STEPS) return; }
  if (mode === 'lift') {
    const share = ease(tick / LIFT_STEPS), [x, y, z] = mix(from.at, [0, 0, height], share) as [number, number, number];
    pose(z, mix(from.quat, [1, 0, 0, 0], share), mix(from.joints, straight, share), [x, y]);
    if (tick >= LIFT_STEPS) { mode = 'still'; show(); scope.postMessage({ tell: 'hung' }); return; }
  }
  if (mode === 'limp') player.world.step(null);
  if (mode === 'stand') {
    // Đổi lệnh từ từ: gạt cần hết cỡ một cái mà lệnh nhảy theo thì robot dễ vấp.
    speed += Math.max(-0.02, Math.min(0.015, wantSpeed - speed));
    turn += Math.max(-0.05, Math.min(0.05, wantTurn - turn));
    side += Math.max(-0.015, Math.min(0.015, (wantSide && Math.sign(wantSide) * Math.max(LEAST_SIDE, Math.abs(wantSide))) - side));
    await player.step([speed, side, turn]);
  }
  show();
}
/** Lời nhắn chỉ được xử lý giữa hai bước, không chen vào lúc policy đang tính. */
const waiting: Ask[] = [];
async function loop(): Promise<void> {
  try {
    for (let one = waiting.shift(); one; one = waiting.shift()) {
      if (one.ask === 'hang') begin('still');
      if (one.ask === 'bend') begin('bend');
      if (one.ask === 'run') begin(one.how);
      if (one.ask === 'lift') begin('lift');
      if (one.ask === 'drive') { wantSpeed = one.speed; wantTurn = one.turn; wantSide = one.side; }
    }
    await step();
  } catch (error) { mode = 'still'; scope.postMessage({ tell: 'error', message: String(error) }); }
  last = Math.max(last + STEP_MS, performance.now() - MOST_LATE_MS);
  setTimeout(loop, Math.max(0, last - performance.now()));
}
scope.onmessage = ({ data }) => { waiting.push(data); };
openEngine().then((engine) => engine.play('walk')).then((opened) => {
  player = opened;
  pose(1, [1, 0, 0, 0], straight);
  height = 1 - Math.min(...opened.world.soles().map(([, , z]) => z)) + GAP;
  pose(height, [1, 0, 0, 0], straight);
  scope.postMessage({ tell: 'ready', bodies: opened.world.bodies, hang: opened.world.poses() });
  void loop();
}, (error: unknown) => scope.postMessage({ tell: 'error', message: String(error) }));
