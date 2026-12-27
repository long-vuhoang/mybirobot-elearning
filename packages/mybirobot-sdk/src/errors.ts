export type RobotErrorCode =
  | 'INVALID_VALUE' | 'UNKNOWN_COMMAND' | 'WRONG_ROBOT' | 'NOT_READY' | 'BUSY' | 'NOT_STARTED' | 'NOT_ALLOWED'
  | 'UNREACHABLE' | 'UNKNOWN_OBJECT' | 'FELL' | 'TIMEOUT' | 'NO_PROGRESS' | 'STOPPED' | 'PHYSICS_ERROR'
  | 'STUDENT_CODE' | 'STUDENT_TIMEOUT' | 'LOAD_FAILED';

export interface RobotErrorData {
  code: RobotErrorCode;
  message: string;
  line?: number;
}

export class RobotError extends Error {
  override name = 'RobotError';
  readonly code: RobotErrorCode;
  readonly line: number | undefined;

  constructor(code: RobotErrorCode, message: string, line?: number) {
    super(message);
    this.code = code;
    this.line = line;
  }

  toData(): RobotErrorData {
    return this.line === undefined ? { code: this.code, message: this.message } : { code: this.code, message: this.message, line: this.line };
  }

  static from(error: unknown, fallback: RobotErrorCode = 'PHYSICS_ERROR'): RobotError {
    if (error instanceof RobotError) return error;
    if (isErrorData(error)) return new RobotError(error.code, error.message, error.line);
    return new RobotError(fallback, error instanceof Error ? error.message : String(error));
  }
}

function isErrorData(value: unknown): value is RobotErrorData {
  return typeof value === 'object' && value !== null && !(value instanceof Error) && 'code' in value && 'message' in value;
}
