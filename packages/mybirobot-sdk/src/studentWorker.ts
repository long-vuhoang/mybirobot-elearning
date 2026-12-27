import { RobotError } from './errors.ts';
import type { StudentInput, StudentOutput } from './protocol.ts';
import type { SendCommand } from './robotApi.ts';
import { runStudentProgram } from './studentProgram.ts';

const MAX_LOG_LINES_PER_SECOND = 20;
const NETWORK_AND_STORAGE = ['fetch', 'XMLHttpRequest', 'WebSocket', 'WebTransport', 'EventSource', 'importScripts', 'indexedDB', 'caches', 'BroadcastChannel', 'Worker'];

const scope = globalThis as unknown as { onmessage: ((event: MessageEvent<StudentInput>) => void) | null; postMessage(message: StudentOutput): void };
const post = scope.postMessage.bind(globalThis);
const waiting = new Map<number, { resolve: (value: unknown) => void; reject: (error: RobotError) => void }>();
let nextId = 1;
let logWindowStart = 0;
let logLines = 0;

const send: SendCommand = (name, args) => {
  const error = new RobotError('STOPPED', '');
  return new Promise((resolve, reject) => {
    const id = nextId++;
    waiting.set(id, { resolve, reject: (cause) => reject(withStudentStack(cause, error)) });
    try {
      post({ kind: 'command', id, name, args });
    } catch {
      waiting.delete(id);
      reject(withStudentStack(new RobotError('INVALID_VALUE', `Lệnh ${name} nhận giá trị không gửi được, ví dụ một hàm.`), error));
    }
  });
};

/** Lỗi từ robot không biết dòng nào gọi nó, nên giữ lại dấu vết lúc gửi lệnh. */
function withStudentStack(cause: RobotError, origin: RobotError): RobotError {
  const error = new RobotError(cause.code, cause.message);
  if (origin.stack) error.stack = origin.stack;
  return error;
}

function log(...values: unknown[]): void {
  const now = performance.now();
  if (now - logWindowStart > 1000) { logWindowStart = now; logLines = 0; }
  if (++logLines > MAX_LOG_LINES_PER_SECOND) return;
  const text = values.map((v) => (typeof v === 'object' ? JSON.stringify(v) : String(v))).join(' ').slice(0, 500);
  post({ kind: 'log', text: logLines === MAX_LOG_LINES_PER_SECOND ? `${text}\n(in quá nhanh, bỏ bớt dòng)` : text });
}

function removeNetworkAndStorage(): void {
  for (const name of NETWORK_AND_STORAGE) Object.defineProperty(globalThis, name, { value: undefined, writable: false, configurable: false });
  Object.assign(console, { log, info: log, warn: log, error: log });
}

async function run(code: string): Promise<void> {
  try {
    post({ kind: 'finished', ...(await runStudentProgram(code, send, log)) });
  } catch (error) {
    post({ kind: 'crashed', error: RobotError.from(error, 'STUDENT_CODE').toData() });
  }
}

scope.onmessage = ({ data }) => {
  if (data.kind === 'ping') post({ kind: 'pong' });
  else if (data.kind === 'run') { removeNetworkAndStorage(); void run(data.code); } else {
    const call = waiting.get(data.id);
    waiting.delete(data.id);
    if (data.kind === 'reply') call?.resolve(data.value);
    else call?.reject(RobotError.from(data.error));
  }
};
