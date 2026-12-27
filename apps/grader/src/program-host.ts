/** Tiến trình KHÔNG tin cậy: chỉ chạy code học sinh và gửi lệnh robot ra ngoài.
 *  Kết quả không lấy từ đây. Tiến trình cha đo thẳng trong mô phỏng của nó. */
import { RobotError, runStudentProgram, type SendCommand } from 'mybirobot-sdk';

type In = { kind: 'run'; code: string } | { kind: 'reply'; id: number; value: unknown } | { kind: 'failure'; id: number; error: { code: string; message: string } };
const post = process.send!.bind(process) as (message: object) => void;
const waiting = new Map<number, { resolve: (v: unknown) => void; reject: (e: RobotError) => void }>();
let nextId = 1;

const send: SendCommand = (name, args) => new Promise((resolve, reject) => {
  const id = nextId++;
  waiting.set(id, { resolve, reject });
  post({ kind: 'command', id, name, args });
});

process.on('message', (message: In) => {
  if (message.kind === 'run') {
    runStudentProgram(message.code, send, () => undefined).then(
      () => post({ kind: 'finished' }),
      (error) => post({ kind: 'crashed', error: RobotError.from(error, 'STUDENT_CODE').toData() }),
    );
    return;
  }
  const call = waiting.get(message.id);
  waiting.delete(message.id);
  if (message.kind === 'reply') call?.resolve(message.value);
  else call?.reject(RobotError.from(message.error));
});
