/** Tiến trình KHÔNG tin cậy: chỉ chạy code học sinh và gửi lệnh robot ra ngoài.
 *  Kết quả không lấy từ đây. Tiến trình cha đo thẳng trong mô phỏng của nó. */
import { Socket } from 'node:net';
import { RobotError, runStudentProgram, type SendCommand } from 'mybirobot-sdk';
import { CHANNEL_FD, receive, send } from './channel.ts';

type In = { kind: 'run'; code: string } | { kind: 'reply'; id: number; value: unknown } | { kind: 'failure'; id: number; error: { code: string; message: string } };
const channel = new Socket({ fd: CHANNEL_FD, readable: true, writable: true });
const waiting = new Map<number, { resolve: (v: unknown) => void; reject: (e: RobotError) => void }>();
let nextId = 1;

// Promise hỏng mà không ai chờ thì trình duyệt cho qua, còn Node mặc định tắt cả tiến trình: bài được 3 sao trên web lại trượt ở đây.
process.on('unhandledRejection', () => undefined);

const command: SendCommand = (name, args) => new Promise((resolve, reject) => {
  const id = nextId++;
  waiting.set(id, { resolve, reject });
  // Các lệnh gọi liền nhau đi chung một lần gửi. Gửi lẻ thì bài quên await lúc báo lỗi, lúc không, tùy lệnh sau tới kịp hay chưa.
  if (!channel.writableCorked) { channel.cork(); setImmediate(() => channel.uncork()); }
  try { send(channel, { kind: 'command', id, name, args }); } catch {
    // Cùng mã lỗi và cùng câu với student-worker của SDK. Tạo lỗi ngay tại đây thì còn biết dòng nào của học sinh gọi lệnh.
    waiting.delete(id);
    reject(new RobotError('INVALID_VALUE', `Lệnh ${name} nhận giá trị không gửi được, ví dụ một hàm.`));
  }
});

receive(channel, (raw) => {
  const message = raw as In;
  if (message.kind === 'run') {
    runStudentProgram(message.code, command, () => undefined).then(
      () => send(channel, { kind: 'finished' }),
      (error) => send(channel, { kind: 'crashed', error: RobotError.from(error, 'STUDENT_CODE').toData() }),
      // Lỗi lạ tới mức không đổi ra chữ được thì thoát, nếu không máy chấm phải chờ hết giờ.
    ).catch(() => process.exit(1));
    return;
  }
  const call = waiting.get(message.id);
  waiting.delete(message.id);
  if (message.kind === 'reply') call?.resolve(message.value);
  else call?.reject(RobotError.from(message.error));
}, () => process.exit(1));
