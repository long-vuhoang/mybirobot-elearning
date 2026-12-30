/** Khi máy chấm chạy trên Cloudflare, nó không tự mở được container. Người trông coi bên ngoài (apps/cloud/src/foreman.ts) mở hộ rồi nối một ống dữ liệu vào đây.
 *  Tiến trình chấm nối vào ống cục bộ, xin một hộp, rồi nói chuyện y như nói với đầu vào và đầu ra của Docker. Tệp này chỉ chuyển byte, không đọc nội dung.
 *
 *  Cổng này không ra ngoài Internet: chỉ người trông coi gọi vào được, hộp chạy code thì không có mạng.
 *  Dòng đầu của mỗi kết nối: "giu" là đường điều khiển, "hop <số>" là ống của một hộp. Trên đường điều khiển mỗi dòng là một JSON:
 *    ra:  { open: số }            cần một hộp mới
 *         { done: số }            xong với hộp này, hủy đi. Phải nói riêng: ống dữ liệu có thể đang nghẽn, đóng nó thì bên kia chưa chắc biết
 *         { idle: n }             đã hết việc, tính tới lần gọi thứ n
 *    vào: { wake: n }             lần gọi thứ n: có bài mới
 *         { exit: số } { lost: số }   chương trình trong hộp tự dừng, hoặc mất hộp mà không biết vì sao */
import { rmSync } from 'node:fs';
import { createServer, type Server, type Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Hub gửi dòng này khi biết chắc chương trình đã tự dừng. Ống đóng mà không có nó là mất kết nối. Code học sinh giả được dòng này, nhưng chỉ tự làm mình trượt. */
export const EXITED = '#hop-da-dung';
interface Room { near: Socket; far: Socket | null; ended: boolean; how: 'exit' | 'lost' | null }
export interface Hub { path: string; /** Lần gọi mới nhất, và nó tới lúc nào. */ woken(): { count: number; at: number }; idle(): void; close(): void }

/** Đọc đúng dòng đầu, phần thừa trả lại cho ống. */
function firstLine(socket: Socket, then: (line: string) => void): void {
  let seen = Buffer.alloc(0);
  const take = (chunk: Buffer): void => {
    seen = Buffer.concat([seen, chunk]);
    const at = seen.indexOf(10);
    if (at < 0) { if (seen.length > 100) socket.destroy(); return; }
    socket.off('data', take);
    socket.pause();
    if (at + 1 < seen.length) socket.unshift(seen.subarray(at + 1));
    then(seen.subarray(0, at).toString('utf8'));
  };
  socket.on('data', take);
}
export function eachLine(socket: Socket, then: (message: Record<string, unknown>) => void): void {
  let rest = '';
  socket.setEncoding('utf8').on('data', (text: string) => { const lines = (rest + text).split('\n'); rest = lines.pop()!; for (const line of lines) if (line) then(JSON.parse(line) as Record<string, unknown>); });
}
const listening = (server: Server, where: number | string): Promise<void> => new Promise((resolve, reject) => { server.once('error', reject); if (typeof where === 'number') server.listen(where, '0.0.0.0', resolve); else server.listen(where, resolve); });

export async function openHub(port: number): Promise<Hub> {
  const rooms = new Map<number, Room>(), path = join(tmpdir(), `may-cham-${process.pid}.sock`);
  let control: Socket | null = null, lastId = 0, wake = { count: 0, at: Date.now() };
  const tell = (message: object): void => { if (control?.writable) control.write(`${JSON.stringify(message)}\n`); };
  const drop = (id: number): void => { const room = rooms.get(id); if (!room) return; rooms.delete(id); tell({ done: id }); room.near.destroy(); room.far?.destroy(); };
  /** Đủ cả hai: đã đọc hết những gì hộp gửi ra, và đã biết nó dừng kiểu gì. */
  const settle = (id: number): void => {
    const room = rooms.get(id);
    if (!room?.how) return;
    if (room.how === 'lost') drop(id);
    else if (room.ended || !room.far) { rooms.delete(id); tell({ done: id }); room.near.end(`${JSON.stringify({ kind: EXITED })}\n`); room.far?.destroy(); }
  };

  const outside = createServer((socket) => {
    socket.on('error', () => undefined);
    firstLine(socket, (line) => {
      if (line === 'giu') {
        // Người trông coi vừa được dựng lại thì các ống cũ đã mất theo người cũ.
        control?.destroy();
        for (const [id, room] of rooms) if (room.far) drop(id);
        control = socket;
        socket.once('close', () => { if (control !== socket) return; control = null; for (const id of [...rooms.keys()]) drop(id); });
        eachLine(socket, (message) => {
          if (typeof message.wake === 'number') { wake = { count: message.wake, at: Date.now() }; return; }
          const how = 'exit' in message ? 'exit' as const : 'lost' as const, id = Number(message[how]), room = rooms.get(id);
          if (room) { room.how = how; settle(id); }
        });
        socket.resume();
        for (const id of rooms.keys()) tell({ open: id });
        return;
      }
      const id = Number(/^hop (\d+)$/.exec(line)?.[1]), room = rooms.get(id);
      if (!room || room.far) { socket.destroy(); return; }
      room.far = socket;
      let last = 10;
      socket.on('data', (chunk: Buffer) => { last = chunk[chunk.length - 1]!; });
      // Dòng cuối viết dở thì ngắt ra, để dòng báo dừng không dính vào nó.
      socket.once('end', () => { room.ended = true; if (last !== 10 && room.near.writable) room.near.write('\n'); settle(id); });
      socket.once('close', () => { if (!room.ended) drop(id); });
      socket.pipe(room.near, { end: false });
      room.near.pipe(socket);
    });
  });
  const inside = createServer((near) => {
    const id = ++lastId;
    rooms.set(id, { near, far: null, ended: false, how: null });
    near.pause();
    near.on('error', () => undefined);
    near.once('close', () => drop(id));
    tell({ open: id });
  });
  rmSync(path, { force: true });
  await Promise.all([listening(outside, port), listening(inside, path)]);
  return {
    path, woken: () => wake, idle: () => tell({ idle: wake.count }),
    close() { for (const id of [...rooms.keys()]) drop(id); control?.destroy(); outside.close(); inside.close(); rmSync(path, { force: true }); },
  };
}
