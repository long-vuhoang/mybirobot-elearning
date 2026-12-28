/** Lỗi trả cho người dùng, theo ApiError của contracts. message là câu hiện được trên màn. */
import type { ApiError } from 'contracts';

type Code = ApiError['error']['code'];
const STATUS = { UNAUTHENTICATED: 401, FORBIDDEN: 403, NOT_FOUND: 404, INVALID: 400, LOCKED: 403, RATE_LIMITED: 429, INTERNAL: 500 } as const satisfies Record<Code, number>;

export class Failure extends Error {
  readonly code: Code;
  constructor(code: Code, message: string) { super(message); this.code = code; }
  get status(): (typeof STATUS)[Code] { return STATUS[this.code]; }
  toBody(): ApiError { return { error: { code: this.code, message: this.message } }; }
}
