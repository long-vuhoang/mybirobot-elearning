/** Giữ cho container API luôn sống: bật khi có người gọi, chờ nó sẵn sàng, chết thì bật lại, có bản mới thì thay.
 *  Không biết gì về Cloudflare ngoài hình dạng của ctx.container, nên thử được bằng container giả. Tài liệu: developers.cloudflare.com/containers/api/durable-object-container */

/** Phần của ctx.container dùng ở đây. */
export interface Box {
  readonly running: boolean;
  readonly images: Readonly<Record<string, string>>;
  start(options: { image: string; instance: { vcpu: number; memoryMib: number; diskMb: number }; env: Record<string, string>; enableInternet: boolean }): void;
  /** Xong khi container dừng, hỏng khi nó chết với mã khác 0. */
  monitor(): Promise<void>;
  inspect(): Promise<{ image: string } | null>;
  signal(signal: number): void;
  destroy(): Promise<void>;
  setInactivityTimeout(ms: number): Promise<void>;
  getTcpPort(port: number): { fetch(url: string | Request, init?: RequestInit): Promise<Response> };
}
export interface Tools { log(line: object): void; wait(ms: number): Promise<void>; now(): number }

const PORT = 3001, ORIGIN = 'http://api';
/** Đo ngày 2026-12-31, 500 em cùng đặt mật khẩu lần đầu: 1 nhân chờ tới 22 giây, 2 nhân 12 giây, 4 nhân 4 giây, mà web chỉ chờ 15 giây. CPU tính tiền theo phần dùng thật nên nhiều nhân không đắt hơn.
 *  Bộ nhớ thì tính theo phần đã đặt. Lúc cao nhất dùng chưa tới 0,2 GB. */
const SIZE = { vcpu: 4, memoryMib: 1024, diskMb: 2000 };
/** Không ai gọi chừng này thì tắt cho đỡ tốn tiền. Người vào đầu tiên sau đó chờ vài giây. */
const SLEEP_AFTER_MS = 20 * 60_000;
const READY_WITHIN_MS = 30_000, ASK_EVERY_MS = 150, ASK_WAIT_MS = 2000, STOP_WITHIN_MS = 10_000, SIGTERM = 15;
/** Vừa bật đã chết thì nghỉ một chút, đừng để mỗi yêu cầu là một lần bật. */
const REST_MS = 3000;

export class Keeper {
  readonly #box: Box; readonly #env: Record<string, string>; readonly #tools: Tools;
  /** Mọi yêu cầu tới cùng lúc chờ chung một lần bật. */
  #ready: Promise<void> | null = null;
  /** Lần chạy đang theo dõi. gone là lý do nó dừng. */
  #run: { gone: string | null } | null = null;
  #failedAt = Number.NEGATIVE_INFINITY;
  constructor(box: Box, env: Record<string, string>, tools: Tools) { this.#box = box; this.#env = env; this.#tools = tools; }

  /** Chuyển yêu cầu vào container. Trả null khi không tới nơi được, để nơi gọi báo thử lại sau. */
  async forward(request: Request): Promise<Response | null> {
    // Chỉ GET mới được tự gửi lại. Yêu cầu ghi có thể đã làm xong rồi mới đứt, nên để web gửi lại kèm Idempotency-Key.
    const again = request.method === 'GET' ? request.clone() : null;
    for (const attempt of [request, again]) {
      if (!attempt) break;
      try {
        await this.#makeReady();
        return await this.#pass(attempt);
      } catch (error) {
        this.#tools.log({ api: 'không tới được container', why: String((error as Error).message ?? error).slice(0, 200) });
        // Container còn chạy mà gọi không được thì lần sau hỏi lại xem nó đã sẵn sàng chưa.
        this.#ready = null;
      }
    }
    return null;
  }

  /** Đường tới container lỗi với câu trả lời không có thân, nên API gửi kèm một chữ và ở đây bỏ đi. Lý do ở apps/api/src/server.ts. HEAD cũng không có thân, nên hỏi bằng GET. */
  async #pass(request: Request): Promise<Response> {
    const { pathname, search } = new URL(request.url), headers = new Headers(request.headers), head = request.method === 'HEAD';
    headers.set('x-no-empty', '1');
    const response = await this.#box.getTcpPort(PORT).fetch(new Request(ORIGIN + pathname + search, new Request(request, { headers, ...(head && { method: 'GET' }) }))), empty = response.headers.get('x-empty-status');
    if (!empty && !head) return response;
    await response.arrayBuffer();
    const clean = new Headers(response.headers);
    for (const name of ['x-empty-status', 'content-type', 'content-length']) if (empty) clean.delete(name);
    return new Response(null, { status: empty ? Number(empty) : response.status, headers: clean });
  }

  #makeReady(): Promise<void> {
    if (this.#ready && this.#box.running) return this.#ready;
    if (this.#tools.now() - this.#failedAt < REST_MS) return Promise.reject(new Error('vừa bật hỏng, đang nghỉ'));
    const ready = this.#bringUp();
    this.#ready = ready;
    ready.catch(() => { this.#failedAt = this.#tools.now(); if (this.#ready === ready) this.#ready = null; });
    return ready;
  }

  async #bringUp(): Promise<void> {
    const box = this.#box, image = box.images.api;
    if (!image) throw new Error('chưa khai báo ảnh api');
    if (box.running) {
      // Vừa đăng bản mới: phần này chạy mã mới, còn container vẫn là bản cũ. Cho nó trả lời nốt rồi thay.
      const now = await box.inspect();
      if (now?.image && now.image !== image) { this.#tools.log({ api: 'thay bản mới' }); await this.#stop(); }
    }
    const fresh = !box.running;
    if (fresh) { this.#run = null; box.start({ image, instance: SIZE, env: this.#env, enableInternet: true }); }
    const run = this.#watch();
    await box.setInactivityTimeout(SLEEP_AFTER_MS);
    const began = this.#tools.now();
    while (this.#tools.now() - began < READY_WITHIN_MS) {
      if (run.gone) throw new Error(`container ${run.gone} khi chưa kịp sẵn sàng`);
      // Có câu trả lời là API đã mở cổng, kể cả 503 vì mất cơ sở dữ liệu: bật lại container không chữa được chuyện đó.
      try { await (await box.getTcpPort(PORT).fetch(`${ORIGIN}/api/v1/health`, { signal: AbortSignal.timeout(ASK_WAIT_MS) })).arrayBuffer(); if (fresh) this.#tools.log({ api: 'sẵn sàng', ms: this.#tools.now() - began }); return; } catch { await this.#tools.wait(ASK_EVERY_MS); }
    }
    throw new Error('chờ quá lâu mà API chưa mở cổng');
  }

  /** Mỗi lần chạy chỉ theo dõi một lần. */
  #watch(): { gone: string | null } {
    if (this.#run && !this.#run.gone) return this.#run;
    const run: { gone: string | null } = { gone: null };
    this.#run = run;
    void this.#box.monitor().then(() => 'tự dừng', (error: Error & { exitCode?: number }) => `chết với mã ${error.exitCode ?? '?'}`).then((why) => { run.gone = why; if (this.#run === run) this.#ready = null; this.#tools.log({ api: `container ${why}` }); });
    return run;
  }

  async #stop(): Promise<void> {
    const stopped = this.#box.monitor().catch(() => undefined);
    this.#box.signal(SIGTERM);
    await Promise.race([stopped, this.#tools.wait(STOP_WITHIN_MS)]);
    if (this.#box.running) await this.#box.destroy();
  }
}
