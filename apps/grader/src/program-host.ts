/** Tiến trình KHÔNG tin cậy: chỉ chạy code học sinh và gửi lệnh robot ra ngoài.
 *  Kết quả không lấy từ đây. Tiến trình cha đo thẳng trong mô phỏng của nó. */
import { Socket } from 'node:net';
import { RobotError, runStudentProgram, type SendCommand } from 'mybirobot-sdk';
import { CHANNEL_FD, receive, send } from './channel.ts';

type In = { kind: 'run'; code: string } | { kind: 'reply'; id: number; value: unknown } | { kind: 'failure'; id: number; error: { code: string; message: string } };
const channel = new Socket({ fd: CHANNEL_FD, readable: true, writable: true });
const waiting = new Map<number, { resolve: (v: unknown) => void; reject: (e: RobotError) => void }>();
let nextId = 1;

const command: SendCommand = (name, args) => new Promise((resolve, reject) => {
  const id = nextId++;
  waiting.set(id, { resolve, reject });
  // Các lệnh gọi liền nhau đi chung một lần gửi. Gửi lẻ thì bài quên await lúc báo lỗi, lúc không, tùy lệnh sau tới kịp hay chưa.
  if (!channel.writableCorked) { channel.cork(); setImmediate(() => channel.uncork()); }
  send(channel, { kind: 'command', id, name, args });
});

receive(channel, (raw) => {
  const message = raw as In;
  if (message.kind === 'run') {
    runStudentProgram(message.code, command, () => undefined).then(
      () => send(channel, { kind: 'finished' }),
      (error) => send(channel, { kind: 'crashed', error: RobotError.from(error, 'STUDENT_CODE').toData() }),
    );
    return;
  }
  const call = waiting.get(message.id);
  waiting.delete(message.id);
  if (message.kind === 'reply') call?.resolve(message.value);
  else call?.reject(RobotError.from(message.error));
}, () => process.exit(1));
