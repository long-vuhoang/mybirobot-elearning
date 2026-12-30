/** Hộp chạy code học sinh: một container mới, không mạng, không có khóa nào, dùng một lần rồi hủy. Mỗi container là một máy ảo riêng.
 *  Chương trình trong hộp (apps/grader/src/program-host.ts) nói qua đầu vào và đầu ra chuẩn, y như khi chạy bằng Docker. */
export interface Process { stdin: WritableStream<Uint8Array> | null; stdout: ReadableStream<Uint8Array> | null; exitCode: Promise<number> }
export interface RoomBox {
  readonly images: Readonly<Record<string, string>>;
  start(options: { image: string; instance: { vcpu: number; memoryMib: number; diskMb: number }; entrypoint: string[]; enableInternet: boolean }): void;
  monitor(): Promise<void>;
  destroy(): Promise<void>;
  exec(command: string[], options?: { stdin: 'pipe'; stderr: 'ignore' }): Promise<Process>;
}
/** Mức nhỏ nhất Cloudflare cho. Một nhân, như lúc chạy bằng Docker. */
const SIZE = { vcpu: 1, memoryMib: 256, diskMb: 2000 };
/** Tự tắt sau chừng này giây, phòng khi không ai kịp hủy. */
const LIFE_SECONDS = '180';

export class RoomKeeper {
  readonly #box: RoomBox;
  #unwanted = false;
  #ended: Promise<'exit' | 'lost'> | null = null;
  constructor(box: RoomBox) { this.#box = box; }

  async run(input: ReadableStream<Uint8Array>): Promise<ReadableStream<Uint8Array>> {
    const box = this.#box, image = box.images.sandbox;
    if (!image) throw new Error('chưa khai báo ảnh sandbox');
    if (this.#ended || this.#unwanted) throw new Error('hộp này đã dùng rồi, hoặc không cần nữa');
    let started: (process: Process) => void = () => undefined;
    const process = new Promise<Process>((resolve) => { started = resolve; });
    box.start({ image, instance: SIZE, entrypoint: ['sleep', LIFE_SECONDS], enableInternet: false });
    const dead = box.monitor().then(() => 'lost' as const, () => 'lost' as const);
    // Có mã thoát chưa chắc là chương trình tự dừng: cả hộp bị sập thì cũng ra mã 137, và đổ cho em là oan. Hộp còn chạy được lệnh khác thì mới là tại chương trình.
    const alive = async (): Promise<'exit' | 'lost'> => ((await (await box.exec(['true'])).exitCode) === 0 ? 'exit' : 'lost');
    this.#ended = Promise.race([process.then(({ exitCode }) => exitCode).then(alive).catch(() => 'lost' as const), dead]);
    const running = await box.exec(['sh', '/mo.sh'], { stdin: 'pipe', stderr: 'ignore' });
    started(running);
    // Ống đóng thì không hủy ở đây: những chữ cuối của chương trình có thể còn trên đường ra. Người trông coi gọi discard khi đã xong.
    void input.pipeTo(running.stdin!).catch(() => undefined);
    return running.stdout!;
  }
  /** Bỏ hộp đi. Gọi trước cả khi kịp mở thì hộp không mở nữa. */
  async discard(): Promise<void> { this.#unwanted = true; if (this.#ended) await this.#box.destroy(); }
  ended(): Promise<'exit' | 'lost'> { return this.#ended ?? Promise.resolve('lost'); }
}
