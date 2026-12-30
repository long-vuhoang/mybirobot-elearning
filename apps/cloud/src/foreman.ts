/** Trông coi máy chấm: có bài nộp thì bật, máy chấm cần hộp chạy code thì mở hộ, hết việc thì tắt. Nói chuyện với apps/grader/src/hub.ts, giao kèo ghi ở đó.
 *  Không biết gì về Cloudflare ngoài hình dạng của vài hàm, nên thử được bằng đồ giả. */
import type { Tools } from './keeper.ts';

export interface Pipe { opened: Promise<unknown>; readable: ReadableStream<Uint8Array>; writable: WritableStream<Uint8Array> }
/** Phần của ctx.container dùng cho máy chấm. */
export interface GraderBox {
  readonly running: boolean;
  readonly images: Readonly<Record<string, string>>;
  start(options: { image: string; instance: { vcpu: number; memoryMib: number; diskMb: number }; env: Record<string, string>; enableInternet: boolean }): void;
  monitor(): Promise<void>;
  inspect(): Promise<{ image: string } | null>;
  signal(signal: number): void;
  destroy(): Promise<void>;
  setInactivityTimeout(ms: number): Promise<void>;
  getTcpPort(port: number): { connect(address: string): Pipe };
}
/** Một hộp chạy code, mỗi cái một container riêng. */
export interface Room { run(input: ReadableStream<Uint8Array>): Promise<ReadableStream<Uint8Array>>; /** Chờ tới khi chương trình dừng. */ ended(): Promise<'exit' | 'lost'>; /** Hủy, dù đang làm gì. */ discard(): Promise<void> }
/** Chuông báo của Durable Object. Còn việc thì cứ một lúc lại đổ, để máy chấm chết hay người trông coi bị dựng lại thì vẫn có người bật lên. */
export interface Bell { set(at: number): Promise<void>; clear(): Promise<void> }

const PORT = 3002, ADDRESS = `10.0.0.1:${PORT}`;
/** Bốn tiến trình chấm. Đo ngày 2026-12-31: 40 bài cùng lúc xong trong 22 giây, dùng tối đa 1,2 GB. Bộ nhớ trả tiền theo mức đặt, nhưng chỉ trong lúc bật. */
const SIZE = { vcpu: 4, memoryMib: 2048, diskMb: 4000 }, GRADERS = '4';
const BELL_MS = 30_000, REACH_WITHIN_MS = 30_000, ASK_EVERY_MS = 200, STOP_WITHIN_MS = 10_000, FORGET_AFTER_MS = 10 * 60_000, SIGTERM = 15;

export class Foreman {
  readonly #box: GraderBox; readonly #env: Record<string, string>; readonly #openRoom: () => Room; readonly #bell: Bell; readonly #tools: Tools;
  readonly #rooms = new Map<number, Room>();
  #wakes = 0;
  #reaching: Promise<void> | null = null;
  #control: WritableStreamDefaultWriter<Uint8Array> | null = null;
  constructor(box: GraderBox, env: Record<string, string>, openRoom: () => Room, bell: Bell, tools: Tools) { this.#box = box; this.#env = env; this.#openRoom = openRoom; this.#bell = bell; this.#tools = tools; }

  /** Có bài mới. Gọi bao nhiêu lần cũng được. */
  async wake(): Promise<void> {
    this.#wakes++;
    await this.#bell.set(this.#tools.now() + BELL_MS);
    await this.#reach();
    await this.#tell({ wake: this.#wakes });
  }
  /** Chuông đổ mà chưa ai cho nghỉ, tức là vẫn còn việc. */
  async ring(): Promise<void> { await this.#bell.set(this.#tools.now() + BELL_MS); await this.#reach(); }

  async #tell(message: object): Promise<void> { await this.#control?.write(new TextEncoder().encode(`${JSON.stringify(message)}\n`)).catch(() => undefined); }

  #reach(): Promise<void> {
    if (this.#reaching) return this.#reaching;
    if (this.#control && this.#box.running) return Promise.resolve();
    const reaching = this.#connect().catch((error: unknown) => { this.#tools.log({ grader: 'không bật được', why: String((error as Error).message ?? error).slice(0, 200) }); }).finally(() => { this.#reaching = null; });
    this.#reaching = reaching;
    return reaching;
  }

  async #connect(): Promise<void> {
    const box = this.#box, image = box.images.grader;
    if (!image) throw new Error('chưa khai báo ảnh grader');
    if (box.running) { const now = await box.inspect(); if (now?.image && now.image !== image) { this.#tools.log({ grader: 'thay bản mới' }); await this.#stop(); } }
    const began = this.#tools.now();
    let gone = false;
    if (!box.running) {
      this.#control = null;
      box.start({ image, instance: SIZE, env: { ...this.#env, HUB_PORT: String(PORT), GRADERS }, enableInternet: true });
      box.monitor().then(() => 'tự dừng', (error: Error & { exitCode?: number }) => `chết với mã ${error.exitCode ?? '?'}`).then((why) => { gone = true; this.#tools.log({ grader: `container ${why}` }); });
    }
    await box.setInactivityTimeout(FORGET_AFTER_MS);
    for (;;) {
      try {
        const line = box.getTcpPort(PORT).connect(ADDRESS);
        await line.opened;
        const writer = line.writable.getWriter();
        await writer.write(new TextEncoder().encode('giu\n'));
        this.#control = writer;
        // Người trông coi vừa được dựng lại thì đếm lại từ đầu, nên phải báo số đang đếm.
        await this.#tell({ wake: this.#wakes });
        void this.#listen(line.readable, writer);
        this.#tools.log({ grader: 'sẵn sàng', ms: this.#tools.now() - began });
        return;
      } catch (error) {
        if (gone || this.#tools.now() - began > REACH_WITHIN_MS) throw error;
        await this.#tools.wait(ASK_EVERY_MS);
      }
    }
  }

  async #listen(readable: ReadableStream<Uint8Array>, control: WritableStreamDefaultWriter<Uint8Array>): Promise<void> {
    const decoder = new TextDecoder(), reader = readable.getReader();
    let rest = '';
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const lines = (rest + decoder.decode(value, { stream: true })).split('\n');
        rest = lines.pop()!;
        for (const line of lines) {
          const message = JSON.parse(line) as { open?: number; done?: number; idle?: number };
          if (message.open !== undefined) void this.#serve(message.open);
          if (message.done !== undefined) this.#discard(message.done);
          // Có bài mới tới sau khi máy chấm nói câu này thì coi như chưa nói.
          if (message.idle !== undefined && message.idle === this.#wakes) { await this.#rest(); return; }
        }
      }
    } catch { /* máy chấm chết, chuông sẽ bật lại */ }
    if (this.#control === control) this.#control = null;
    // Không còn máy chấm thì không ai cần các hộp nữa.
    for (const id of [...this.#rooms.keys()]) this.#discard(id);
  }
  #discard(id: number): void { const room = this.#rooms.get(id); this.#rooms.delete(id); room?.discard().catch(() => undefined); }

  /** Mở một hộp rồi nối hai ống. Đầu nào đóng thì đầu kia cũng đóng. */
  async #serve(id: number): Promise<void> {
    let how: 'exit' | 'lost' = 'lost';
    try {
      const line = this.#box.getTcpPort(PORT).connect(ADDRESS), room = this.#openRoom();
      this.#rooms.set(id, room);
      await line.opened;
      const writer = line.writable.getWriter();
      await writer.write(new TextEncoder().encode(`hop ${id}\n`));
      writer.releaseLock();
      const output = await room.run(line.readable), ended = room.ended();
      ended.catch(() => undefined);
      await output.pipeTo(line.writable);
      how = await ended;
    } catch (error) { this.#tools.log({ room: id, why: String((error as Error).message ?? error).slice(0, 200) }); }
    await this.#tell({ [how]: id });
    this.#discard(id);
  }

  async #rest(): Promise<void> {
    this.#control = null;
    const wakes = this.#wakes;
    await this.#bell.clear();
    this.#tools.log({ grader: 'hết việc, tắt' });
    // Giữ chỗ trong lúc tắt: ai gọi tới thì chờ tắt xong rồi bật lại.
    this.#reaching = this.#stop().catch(() => undefined).then(() => { this.#reaching = null; });
    await this.#reaching;
    if (this.#wakes !== wakes) { await this.#bell.set(this.#tools.now() + BELL_MS); await this.#reach(); await this.#tell({ wake: this.#wakes }); }
  }
  async #stop(): Promise<void> {
    const stopped = this.#box.monitor().catch(() => undefined);
    this.#box.signal(SIGTERM);
    await Promise.race([stopped, this.#tools.wait(STOP_WITHIN_MS)]);
    if (this.#box.running) await this.#box.destroy();
  }
}
