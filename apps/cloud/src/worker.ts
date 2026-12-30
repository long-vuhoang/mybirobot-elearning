/** Điểm vào trên Cloudflare: phát web, và chuyển /api vào container API. Cách chạy ở README.md. */
import { DurableObject } from 'cloudflare:workers';
import { answer, type Env, unavailable } from './gate.ts';
import { type Box, Keeper } from './keeper.ts';

/** Trông coi container API. Chỉ có một, tên "api". */
export class ApiServer extends DurableObject<Env> {
  readonly #keeper: Keeper | null;
  constructor(ctx: { container?: Box }, env: Env) {
    super(ctx, env);
    // Chỉ ghi chuyện của máy, không bao giờ ghi yêu cầu hay địa chỉ cơ sở dữ liệu.
    // biome-ignore lint/suspicious/noConsole: Cloudflare chỉ nhận log qua console
    const log = (line: object): void => console.log(JSON.stringify(line));
    if (!ctx.container || !env.DATABASE_URL) log({ api: 'chưa cấu hình', container: !!ctx.container, database: !!env.DATABASE_URL });
    this.#keeper = ctx.container && env.DATABASE_URL ? new Keeper(ctx.container, { DATABASE_URL: env.DATABASE_URL, SHOW_DRAFTS: env.SHOW_DRAFTS ?? '0' }, { log, wait: (ms) => new Promise((resolve) => { setTimeout(resolve, ms); }), now: () => Date.now() }) : null;
  }
  async fetch(request: Request): Promise<Response> { return (await this.#keeper?.forward(request)) ?? unavailable(); }
}

export default { fetch: answer };
