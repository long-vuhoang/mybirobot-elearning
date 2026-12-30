/** Chấm bài 3D. Phần này TIN CẬY: giữ mô phỏng, nhận lệnh từ container, tự đo kết quả. */
import type { Lab3dLesson, SubmissionPayload } from 'contracts';
import { type Evidence, extraScenes, gradeRun } from 'grading/lab3d';
import { LESSONS } from 'lessons';
import { RobotError, type RobotErrorCode, type RunReport, type Scene } from 'mybirobot-sdk';
import { loadNodeEngine } from 'sim-core/node';
import { openSandbox, type Sandbox, SandboxLost, type Stopped, steady } from './sandbox.ts';
import type { Verdict } from './verdict.ts';

const WALL_LIMIT_MS = 20_000;
/** Cùng seed với lúc học sinh bấm Chạy, nên hai bên phải ra cùng kết quả. */
const SEED = 0;
/** Nạp một lần rồi dùng cho mọi bài nộp. Chỉ nạp khi có bài 3D đầu tiên. */
let loading: ReturnType<typeof loadNodeEngine> | undefined;
const engineOf = (): ReturnType<typeof loadNodeEngine> => { loading ??= loadNodeEngine(); return loading; };

const SAID: Record<Stopped, [RobotErrorCode, string]> = {
  timeout: ['STUDENT_TIMEOUT', 'Chương trình chạy quá lâu trên máy chủ.'],
  exited: ['STUDENT_CODE', 'Chương trình dừng đột ngột.'],
  lost: ['STUDENT_CODE', 'Chương trình dừng đột ngột.'],
  broken: ['STUDENT_CODE', 'Chương trình gửi dữ liệu lạ cho máy chấm.'],
};
const stoppedBy = (why: Stopped): RobotError => new RobotError(...SAID[why]);
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** Chạy một chương trình trong một cảnh. Lỗi của học sinh nằm trong report.error. Chỉ ném khi chính máy chấm hỏng. */
export async function simulate(scene: Scene, code: string, { blocks = null, seed = SEED, limitMs = WALL_LIMIT_MS, sandbox }: { blocks?: number | null; seed?: number; limitMs?: number; sandbox?: Promise<Sandbox> } = {}): Promise<Evidence> {
  return steady((last, first) => attempt(scene, code, blocks, seed, limitMs, (first && sandbox) || openSandbox(), last));
}
async function attempt(scene: Scene, code: string, blocks: number | null, seed: number, limitMs: number, sandbox: Promise<Sandbox>, last: boolean): Promise<Evidence> {
  const [room, engine] = await Promise.all([sandbox, engineOf()]), session = engine.createSession(scene);
  try {
    await session.reset(seed);
    const result = await room.talk<{ error: RobotError | null }>({ kind: 'run', code }, ({ kind, id, name, args, error }, reply) => {
      // Code học sinh ghi được thẳng vào kênh, nên tin nào cũng có thể là giả. Nói "xong" sớm cũng không sao, vì kết quả đo ở đây.
      if (kind === 'finished') return { error: null };
      if (kind === 'crashed' && isRecord(error) && typeof error.code === 'string' && typeof error.message === 'string') return { error: new RobotError(error.code as RobotErrorCode, error.message.slice(0, 500), typeof error.line === 'number' ? error.line : undefined) };
      if (kind !== 'command' || typeof id !== 'number' || typeof name !== 'string' || !isRecord(args)) return { error: stoppedBy('broken') };
      session.execute(name, args).then((value) => reply({ kind: 'reply', id, value }), (cause) => reply({ kind: 'failure', id, error: RobotError.from(cause).toData() }));
      return undefined;
    }, limitMs);
    if ('stopped' in result && result.stopped === 'lost' && !last) throw new SandboxLost();
    const error = 'value' in result ? result.value.error : stoppedBy(result.stopped);
    await session.cancel();
    const measured = session.report(), report: RunReport = { ...measured, ok: error === null && measured.ok, error: error?.toData() ?? measured.error };
    return { scene, code, blocks, report, recording: session.recording };
  } finally { room.close(); await session.dispose(); }
}

/** Chương trình nhỏ nhất có cả khối thường lẫn ô số điền sẵn. */
const SAMPLE = { blocks: { languageVersion: 0, blocks: [{ type: 'robot_start', next: { block: { type: 'robot_wait', inputs: { SECONDS: { shadow: { type: 'math_number', fields: { NUM: 1 } } } } } } }] } };
type Lab3dPayload = Extract<SubmissionPayload, { kind: 'lab3d' }>;
/** Code sẽ chạy, và số khối. null khi bài nộp không phải là chương trình của bài này. */
async function programOf(payload: Lab3dPayload, allowed: readonly string[]): Promise<{ code: string; blocks: number | null } | null> {
  if (payload.mode === 'code') return { code: payload.code, blocks: null };
  // Tự sinh code và tự đếm khối, không dùng code hay con số trình duyệt gửi lên.
  const { readBlocks } = await import(new URL('../dist/blocks.mjs', import.meta.url).href) as typeof import('./blocks.ts');
  try {
    const { code, count, types } = readBlocks(payload.workspace);
    // Ô số điền sẵn không nằm trong danh sách khối của bài. Khối khác thì học sinh không lấy ra được từ hộp khối.
    return types.every((type) => type === 'math_number' || allowed.includes(type)) ? { code, blocks: count } : null;
  } catch (error) {
    // Bộ đọc khối hỏng mà cứ coi là bài sai thì cả trường bị 0 sao mà không ai biết. Mẫu đọc được thì mới là lỗi của bài nộp.
    if (readBlocks(SAMPLE).code !== 'await robot.start();\nawait robot.wait(1);') throw error;
    return null;
  }
}

export async function gradeLab3d(lesson: Lab3dLesson, payload: Lab3dPayload): Promise<Verdict> {
  const play = LESSONS.find(({ id }) => id === lesson.sdkLesson)?.play;
  if (!play) throw new Error(`Bài ${lesson.id} trỏ tới bài ${lesson.sdkLesson} của SDK, mà bài đó không chạy được.`);
  const program = payload.mode === play.mode ? await programOf(payload, play.blocks ?? []) : null;
  if (!program) return { stars: 0, message: 'Bài nộp không đúng kiểu của bài này.' };
  const { code, blocks } = program;
  // Sao 2 và sao 3 thường phải chạy lại nhiều cảnh, nên trong lúc chạy cảnh này thì mở sẵn container cho cảnh sau.
  let left = 1 + lesson.stars.flat().reduce((sum, rule) => sum + extraScenes(rule, play.scene).length, 0), spare: Promise<Sandbox> | undefined;
  const run = (scene: Scene): Promise<Evidence> => {
    const sandbox = spare ?? openSandbox();
    spare = --left > 0 ? openSandbox() : undefined;
    // Không dùng tới thì cũng không ai chờ nó. Lúc dùng tới mà hỏng thì simulate ném lỗi.
    spare?.catch(() => undefined);
    return simulate(scene, code, { blocks, sandbox });
  };
  try {
    const { stars, message } = await gradeRun(lesson.stars, play.checks, await run(play.scene), run);
    return { stars, message };
  } finally { spare?.then((room) => room.close(), () => undefined); }
}
