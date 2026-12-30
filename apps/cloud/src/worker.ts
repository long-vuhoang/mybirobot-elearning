/** Điểm vào trên Cloudflare: phát web, chuyển /api vào container API, và trông coi máy chấm. Cách chạy ở docs/15. */
import { DurableObject } from 'cloudflare:workers';
import { Foreman, type GraderBox } from './foreman.ts';
import { answer, type Env as GateEnv, unavailable } from './gate.ts';
import { type Box, Keeper, type Tools } from './keeper.ts';
import { type RoomBox, RoomKeeper } from './room.ts';

interface Env extends GateEnv { SANDBOX: { newUniqueId(): unknown; get(id: unknown): ReturnType<ConstructorParameters<typeof Foreman>[2]> } }
interface Storage { setAlarm(at: number): Promise<void>; deleteAlarm(): Promise<void> }

// Chỉ ghi chuyện của máy, không bao giờ ghi yêu cầu, bài làm hay địa chỉ cơ sở dữ liệu.
// biome-ignore lint/suspicious/noConsole: Cloudflare chỉ nhận log qua console
const log = (line: object): void => console.log(JSON.stringify(line));
const tools: Tools = { log, wait: (ms) => new Promise((resolve) => { setTimeout(resolve, ms); }), now: () => Date.now() };

/** Trông coi container API. Chỉ có một, tên "api". */
export class ApiServer extends DurableObject<Env> {
  readonly #keeper: Keeper | null;
  constructor(ctx: { container?: Box }, env: Env) {
    super(ctx, env);
    if (!ctx.container || !env.DATABASE_URL) log({ api: 'chưa cấu hình', container: !!ctx.container, database: !!env.DATABASE_URL });
    this.#keeper = ctx.container && env.DATABASE_URL ? new Keeper(ctx.container, { DATABASE_URL: env.DATABASE_URL, SHOW_DRAFTS: env.SHOW_DRAFTS ?? '0' }, tools) : null;
  }
  async fetch(request: Request): Promise<Response> { return (await this.#keeper?.forward(request)) ?? unavailable(); }
}

/** Trông coi container máy chấm. Chỉ có một, tên "grader". */
export class Grader extends DurableObject<Env> {
  readonly #foreman: Foreman | null;
  constructor(ctx: { container?: GraderBox; storage: Storage }, env: Env) {
    super(ctx, env);
    this.#foreman = ctx.container && env.DATABASE_URL ? new Foreman(ctx.container, { DATABASE_URL: env.DATABASE_URL }, () => env.SANDBOX.get(env.SANDBOX.newUniqueId()), { set: (at) => ctx.storage.setAlarm(at), clear: () => ctx.storage.deleteAlarm() }, tools) : null;
  }
  async wake(): Promise<void> { await this.#foreman?.wake(); }
  async alarm(): Promise<void> { await this.#foreman?.ring(); }
}

/** Một hộp chạy code học sinh. Mỗi lần chạy là một cái mới. Không được đưa khóa nào vào đây. */
export class Sandbox extends DurableObject<Env> {
  readonly #room: RoomKeeper;
  constructor(ctx: { container: RoomBox }, env: Env) { super(ctx, env); this.#room = new RoomKeeper(ctx.container); }
  run(input: ReadableStream<Uint8Array>): Promise<ReadableStream<Uint8Array>> { return this.#room.run(input); }
  ended(): Promise<'exit' | 'lost'> { return this.#room.ended(); }
  discard(): Promise<void> { return this.#room.discard(); }
}

export default { fetch: answer };
