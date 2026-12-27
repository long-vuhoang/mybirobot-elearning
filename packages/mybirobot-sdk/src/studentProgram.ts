import { RobotError } from './errors.ts';
import { createRobotApi, type RobotApi, type SendCommand } from './robotApi.ts';
import { cm, deg, toDegrees, wrapAngle } from './units.ts';

const SOURCE_NAME = 'bai-lam.js';
const LINES_BEFORE_STUDENT_CODE = 3;
const HELPERS = { cm, deg, toDegrees, wrapAngle };

type AsyncFunctionConstructor = new (...args: string[]) => (...values: unknown[]) => Promise<void>;
const AsyncFunction = (async () => undefined).constructor as unknown as AsyncFunctionConstructor;

export interface ProgramOutcome { forgotAwait: boolean }

/** Chạy code học sinh. Trong code có sẵn: robot, log, cm, deg, toDegrees, wrapAngle. */
export async function runStudentProgram(code: string, send: SendCommand, log: (text: string) => void): Promise<ProgramOutcome> {
  const inFlight = new Set<Promise<unknown>>();
  const tracked: SendCommand = (name, args) => {
    const call = send(name, args).finally(() => inFlight.delete(call));
    call.catch(() => undefined);
    inFlight.add(call);
    return call;
  };
  const program = compile(code);
  try {
    await program(createRobotApi(tracked), log, ...Object.values(HELPERS));
    const forgotAwait = inFlight.size > 0;
    await Promise.all(inFlight);
    return { forgotAwait };
  } catch (error) {
    throw describeStudentError(error);
  }
}

function compile(code: string): (robot: RobotApi, log: (text: string) => void, ...helpers: unknown[]) => Promise<void> {
  try {
    return new AsyncFunction('robot', 'log', ...Object.keys(HELPERS), `"use strict";\n${code}\n//# sourceURL=${SOURCE_NAME}`);
  } catch (error) {
    throw new RobotError('STUDENT_CODE', `Code viết sai cú pháp: ${(error as Error).message}`);
  }
}

function describeStudentError(error: unknown): RobotError {
  const line = lineInStudentCode(error);
  if (error instanceof RobotError) return line === undefined ? error : new RobotError(error.code, error.message, line);
  const missingName = error instanceof ReferenceError ? /^(\S+) is not defined/.exec(error.message)?.[1] : undefined;
  const message = missingName ? `Không có gì tên là "${missingName}". Bạn có gõ sai tên không?` : `Lỗi trong code: ${error instanceof Error ? error.message : String(error)}`;
  return new RobotError('STUDENT_CODE', message, line);
}

function lineInStudentCode(error: unknown): number | undefined {
  const found = error instanceof Error ? new RegExp(`${SOURCE_NAME.replace('.', '\\.')}:(\\d+)`).exec(error.stack ?? '')?.[1] : undefined;
  const line = found === undefined ? undefined : Number(found) - LINES_BEFORE_STUDENT_CODE;
  return line !== undefined && line > 0 ? line : undefined;
}

