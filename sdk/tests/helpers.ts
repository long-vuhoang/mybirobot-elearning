import { runStudentProgram, type RunReport, type Scene, type Warning } from 'mybirobot-sdk';
import { loadNodeEngine } from 'sim-core/node';
import type { SimSession } from 'sim-core';

export const engine = await loadNodeEngine();

export async function withSession<T>(scene: Scene, use: (session: SimSession, warnings: Warning[]) => Promise<T>): Promise<T> {
  const warnings: Warning[] = [];
  const session = engine.createSession(scene, { onWarning: (w) => warnings.push(w) });
  try { return await use(session, warnings); } finally { await session.dispose(); }
}

/** Chạy code học sinh trên phiên thật, giống ProgramRunner nhưng không cần trình duyệt. */
export async function runProgram(session: SimSession, code: string, seed = 0): Promise<{ report: RunReport; logs: string[] }> {
  const logs: string[] = [];
  await session.reset(seed);
  try {
    await runStudentProgram(code, (name, args) => session.execute(name, args), (text) => logs.push(text));
    return { report: session.report(), logs };
  } catch (error) {
    const { code: errorCode, message, line } = error as { code: string; message: string; line?: number };
    return { report: { ...session.report(), ok: false, error: line === undefined ? { code: errorCode, message } : { code: errorCode, message, line } }, logs };
  }
}
