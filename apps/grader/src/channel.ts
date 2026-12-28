/** Kênh giữa máy chấm và tiến trình chạy code học sinh: mỗi tin là một dòng base64.
 *  Không dùng fork và process.send, vì Node tự giải mã tin của kênh đó và ném lỗi ở chỗ mình không bắt được.
 *  Chỉ cần tiến trình con ghi vài byte rác là cả máy chấm tắt. */
import type { Duplex } from 'node:stream';
import { deserialize, serialize } from 'node:v8';

/** Số hiệu của kênh trong tiến trình con. 0, 1, 2 là đầu vào, đầu ra và luồng lỗi. */
export const CHANNEL_FD = 3;

/** Dùng v8 thay cho JSON vì JSON đổi NaN thành null, khi đó SDK lấy giá trị mặc định thay vì báo lỗi như trên trình duyệt. */
export const encode = (message: unknown): string => `${serialize(message).toString('base64')}\n`;

export function send(channel: Duplex, message: object): void {
  if (channel.writable) channel.write(encode(message));
}

/** Đóng kênh thì không nhận thêm tin nào, kể cả những tin đã tới cùng lúc. */
export function receive(channel: Duplex, onMessage: (message: unknown) => void, onBroken: () => void, maxLine = Infinity): void {
  let rest = '';
  channel.setEncoding('latin1');
  channel.on('data', (chunk: string) => {
    const lines = (rest + chunk).split('\n');
    rest = lines.pop()!;
    for (const line of lines) {
      if (channel.destroyed) return;
      let message: unknown;
      try { message = deserialize(Buffer.from(line, 'base64')); } catch { onBroken(); return; }
      onMessage(message);
    }
    if (rest.length > maxLine) onBroken();
  });
}
