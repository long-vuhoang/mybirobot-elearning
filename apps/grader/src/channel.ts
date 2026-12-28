/** Kênh giữa máy chấm và chương trình trong container: mỗi tin là một dòng JSON, đi qua đầu vào và đầu ra chuẩn.
 *  Không dùng v8.serialize: đọc nó là chạy bộ giải mã phức tạp trên dữ liệu không tin được, và hai phiên bản Node có thể không đọc được của nhau. */
import type { Readable, Writable } from 'node:stream';

/** JSON đổi NaN thành null, khi đó SDK lấy giá trị mặc định thay vì báo lỗi như trên trình duyệt. Nên những giá trị này phải ghi rõ tên. */
const NAMED: Record<string, unknown> = { NaN: Number.NaN, Infinity: Number.POSITIVE_INFINITY, '-Infinity': Number.NEGATIVE_INFINITY, undefined };
const MARK = '#gia-tri';

/** Ném lỗi với hàm và Symbol, giống postMessage của trình duyệt. */
export const encode = (message: unknown): string => `${JSON.stringify(message, (_, value: unknown) => {
  if (typeof value === 'function' || typeof value === 'symbol') throw new TypeError('Không gửi được hàm.');
  if (typeof value === 'bigint') return { [MARK]: 'bigint', text: String(value) };
  return value === undefined || (typeof value === 'number' && !Number.isFinite(value)) ? { [MARK]: String(value) } : value;
})}\n`;
export const decode = (line: string): unknown => JSON.parse(line, (_, value: unknown) => {
  if (typeof value !== 'object' || value === null || !Object.hasOwn(value, MARK)) return value;
  const name = String((value as Record<string, unknown>)[MARK]);
  if (name === 'bigint') return BigInt(String((value as { text?: unknown }).text));
  if (!Object.hasOwn(NAMED, name)) throw new TypeError('Giá trị lạ.');
  return NAMED[name];
});

/** onBroken: dòng không đọc được, hoặc dài quá maxLine. Sau khi luồng bị đóng thì không nhận thêm tin nào, kể cả những tin đã tới cùng lúc. */
export function receive(from: Readable, onMessage: (message: unknown) => void, onBroken: () => void, maxLine = Infinity): void {
  let parts: string[] = [], length = 0;
  from.setEncoding('utf8');
  from.on('data', (chunk: string) => {
    const lines = chunk.split('\n');
    for (const [i, piece] of lines.entries()) {
      if (from.destroyed) return;
      parts.push(piece);
      length += piece.length;
      if (length > maxLine) { onBroken(); return; }
      if (i === lines.length - 1) continue;
      const line = parts.join('');
      parts = [];
      length = 0;
      let message: unknown;
      try { message = decode(line); } catch { onBroken(); return; }
      onMessage(message);
    }
  });
}
export function send(to: Writable, message: object): void {
  const line = encode(message);
  if (to.writable) to.write(line);
}
