/** Chương trình KHÔNG tin cậy, chạy trong container: chạy code học sinh rồi gửi ra lệnh robot, hoặc danh sách điểm thưởng.
 *  Kết quả không lấy từ đây. Máy chấm tự đo trong mô phỏng của nó. */
import { Socket } from 'node:net';
import { cartRewardOf, type Env, type Lab2dPayload, pendulumRewardOf, problemOf, shareTrig } from 'grading/lab2d';
import { CARTPOLE_SETTINGS, finish, PENDULUM_SETTINGS, trainCart, trainPendulum } from 'lab2d';
import { RobotError, runStudentProgram, type SendCommand } from 'mybirobot-sdk';
import { receive, send } from './channel.ts';

export type Order =
  | { kind: 'run'; code: string }
  | { kind: 'train'; env: Env; payload: Lab2dPayload; seed: number }
  | { kind: 'reply'; id: number; value: unknown }
  | { kind: 'failure'; id: number; error: { code: string; message: string } };

const input = new Socket({ fd: 0, readable: true, writable: false }), output = new Socket({ fd: 1, readable: false, writable: true });
const waiting = new Map<number, { resolve: (v: unknown) => void; reject: (e: RobotError) => void }>();
let nextId = 1;

// Đầu ra chuẩn là kênh nói chuyện với máy chấm. Trên trình duyệt console.log là in ra màn, ở đây thì bỏ đi.
for (const name of ['log', 'info', 'warn', 'error', 'debug', 'trace', 'dir', 'table'] as const) console[name] = () => undefined;
// Promise hỏng mà không ai chờ thì trình duyệt cho qua, còn Node mặc định tắt cả tiến trình: bài được 3 sao trên web lại trượt ở đây.
process.on('unhandledRejection', () => undefined);

const command: SendCommand = (name, args) => new Promise((resolve, reject) => {
  const id = nextId++;
  waiting.set(id, { resolve, reject });
  // Các lệnh gọi liền nhau đi chung một lần gửi. Gửi lẻ thì bài quên await lúc báo lỗi, lúc không, tùy lệnh sau tới kịp hay chưa.
  if (!output.writableCorked) { output.cork(); setImmediate(() => output.uncork()); }
  try { send(output, { kind: 'command', id, name, args }); } catch {
    // Cùng mã lỗi và cùng câu với student-worker của SDK. Tạo lỗi ngay tại đây thì còn biết dòng nào của học sinh gọi lệnh.
    waiting.delete(id);
    reject(new RobotError('INVALID_VALUE', `Lệnh ${name} nhận giá trị không gửi được, ví dụ một hàm.`));
  }
});

/** Huấn luyện như trên trình duyệt, ghi lại mọi số mà hàm của học sinh trả về, theo đúng thứ tự gọi. */
function rewardsOf({ env, payload, seed }: Extract<Order, { kind: 'train' }>): number[] {
  shareTrig();
  const rewards: number[] = [], noted = <A extends number[]>(reward: (...state: A) => number) => (...state: A): number => { const points = reward(...state); rewards.push(points); return points; };
  const network = payload.mode === 'code' ? payload.network : undefined;
  if (env === 'pendulum') finish(trainPendulum(noted(pendulumRewardOf(payload)), seed, network ?? PENDULUM_SETTINGS));
  else finish(trainCart(noted(cartRewardOf(payload)), seed, network ?? CARTPOLE_SETTINGS));
  return rewards;
}

receive(input, (raw) => {
  const message = raw as Order;
  if (message.kind === 'run') {
    runStudentProgram(message.code, command, () => undefined).then(
      () => send(output, { kind: 'finished' }),
      (error) => send(output, { kind: 'crashed', error: RobotError.from(error, 'STUDENT_CODE').toData() }),
      // Lỗi lạ tới mức không đổi ra chữ được thì thoát, nếu không máy chấm phải chờ hết giờ.
    ).catch(() => process.exit(1));
    return;
  }
  if (message.kind === 'train') {
    try { send(output, { kind: 'trained', rewards: rewardsOf(message) }); } catch (error) { send(output, { kind: 'refused', problem: problemOf(error) }); }
    return;
  }
  const call = waiting.get(message.id);
  waiting.delete(message.id);
  if (message.kind === 'reply') call?.resolve(message.value);
  else call?.reject(RobotError.from(message.error));
}, () => process.exit(1));
input.on('end', () => process.exit());
send(output, { kind: 'ready' });
