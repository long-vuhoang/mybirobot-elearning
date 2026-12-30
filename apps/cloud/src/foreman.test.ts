import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Foreman, type GraderBox, type Pipe, type Room } from './foreman.ts';

const text = new TextEncoder(), read = new TextDecoder(), settle = (): Promise<void> => new Promise((resolve) => { setTimeout(resolve, 5); });
interface Line { said: string; push(what: string): void; hangUp(): void }
/** Container máy chấm giả: mỗi kết nối là một đường dây, đọc được người trông coi nói gì và nói ngược lại được. */
function fakeGrader({ slow = 1, images = { grader: 'ban-1' } as Record<string, string> } = {}) {
  const starts: { image: string; enableInternet: boolean; env: Record<string, string> }[] = [], signals: number[] = [], lines: Line[] = [];
  let running = false, image = '', asks = 0, done: () => void = () => undefined, exited: Promise<void> = Promise.resolve();
  const stop = (): void => { running = false; for (const line of lines.splice(0)) line.hangUp(); done(); };
  const box = {
    get running() { return running; }, images,
    start(options: { image: string; enableInternet: boolean; env: Record<string, string> }) { assert.equal(running, false); running = true; image = options.image; asks = 0; starts.push(options); exited = new Promise((resolve) => { done = resolve; }); },
    monitor: () => exited,
    inspect: async () => (running ? { image } : null),
    signal(number: number) { signals.push(number); stop(); },
    async destroy() { stop(); },
    async setInactivityTimeout() { /* không đo ở đây */ },
    getTcpPort: () => ({ connect(): Pipe {
      if (!running || ++asks <= slow) return { opened: Promise.reject(new Error('chưa mở cổng')), readable: new ReadableStream(), writable: new WritableStream() };
      let out!: ReadableStreamDefaultController<Uint8Array>;
      const line: Line = { said: '', push: (what) => out.enqueue(text.encode(what)), hangUp: () => { try { out.close(); } catch { /* đóng rồi */ } } };
      lines.push(line);
      return { opened: Promise.resolve(), readable: new ReadableStream({ start(controller) { out = controller; } }), writable: new WritableStream({ write(chunk) { line.said += read.decode(chunk); } }) };
    } }),
  } satisfies GraderBox;
  return { box, starts, signals, lines, stop, publish: (name: string) => { images.grader = name; } };
}
function make(options?: Parameters<typeof fakeGrader>[0], rooms: () => Room = () => { throw new Error('không ai xin hộp'); }) {
  const grader = fakeGrader(options), bell = { at: null as number | null }, log: object[] = [];
  let clock = 0;
  const foreman = new Foreman(grader.box, { DATABASE_URL: 'bi-mat' }, rooms, { set: async (at) => { bell.at = at; }, clear: async () => { bell.at = null; } }, { log: (line) => { log.push(line); }, wait: async (ms) => { clock += ms; await settle(); }, now: () => clock });
  return { ...grader, foreman, bell, log };
}
/** Hộp giả: nói lại những gì nhận được, dừng kiểu gì thì tùy bài thử. */
function fakeRoom(how: 'exit' | 'lost' = 'exit', says = 'chao\n') {
  const seen = { discarded: 0, got: '' };
  const room: Room = {
    async run(input) { void input.pipeTo(new WritableStream({ write(chunk) { seen.got += read.decode(chunk); } })).catch(() => undefined); return new ReadableStream({ start(controller) { controller.enqueue(text.encode(says)); controller.close(); } }); },
    ended: async () => how, discard: async () => { seen.discarded++; },
  };
  return { room, seen };
}

test('nhiều em nộp cùng lúc: máy chấm chỉ bật một lần, có khóa cơ sở dữ liệu, và chuông đã đặt', async () => {
  const { foreman, starts, lines, bell } = make({ slow: 3 });
  await Promise.all(Array.from({ length: 40 }, () => foreman.wake()));
  assert.deepEqual([starts.length, starts[0]!.env.DATABASE_URL, lines.length, bell.at !== null], [1, 'bi-mat', 1, true]);
  assert.ok(lines[0]!.said.startsWith('giu\n') && lines[0]!.said.includes('{"wake":40}'), lines[0]!.said);
});
test('hết việc thì tắt và thôi đổ chuông; có bài mới thì bật lại', async () => {
  const { foreman, starts, signals, lines, bell } = make();
  await foreman.wake();
  lines[0]!.push('{"idle":1}\n');
  await settle();
  assert.deepEqual([signals, bell.at], [[15], null]);
  await foreman.wake();
  assert.deepEqual([starts.length, bell.at !== null], [2, true]);
});
test('bài mới tới đúng lúc máy chấm vừa nói hết việc: không tắt', async () => {
  const { foreman, signals, lines } = make();
  await foreman.wake();
  await foreman.wake();
  lines[0]!.push('{"idle":1}\n');
  await settle();
  assert.deepEqual(signals, []);
});
test('máy chấm chết: chuông đổ thì bật lại, và đếm tiếp chứ không đứng im', async () => {
  const { foreman, starts, lines, stop } = make();
  await foreman.wake();
  stop();
  await settle();
  await foreman.ring();
  assert.equal(starts.length, 2);
  assert.match(lines[0]!.said, /^giu\n\{"wake":1\}\n/);
});
test('vừa đăng bản mới: thay máy chấm cũ', async () => {
  const grader = fakeGrader(), other = (): Foreman => new Foreman(grader.box, {}, () => { throw new Error('không dùng'); }, { set: async () => undefined, clear: async () => undefined }, { log: () => undefined, wait: settle, now: () => 0 });
  await other().wake();
  grader.publish('ban-2');
  await other().wake();
  assert.deepEqual([grader.starts.map(({ image }) => image), grader.signals], [['ban-1', 'ban-2'], [15]]);
});
test('máy chấm xin hộp: nối hai đầu, báo dừng kiểu gì, rồi hủy hộp', async () => {
  for (const how of ['exit', 'lost'] as const) {
    const { room, seen } = fakeRoom(how), { foreman, lines } = make({}, () => room);
    await foreman.wake();
    lines[0]!.push('{"open":7}\n');
    await settle();
    assert.equal(lines[1]!.said, 'hop 7\nchao\n');
    assert.ok(lines[0]!.said.includes(`{"${how}":7}`), lines[0]!.said);
    assert.equal(seen.discarded, 1);
  }
});
test('không mở được hộp thì báo là mất, không im lặng', async () => {
  const { foreman, lines } = make({}, () => { throw new Error('hết chỗ'); });
  await foreman.wake();
  lines[0]!.push('{"open":3}\n');
  await settle();
  assert.ok(lines[0]!.said.includes('{"lost":3}'));
});
test('chương trình trong hộp treo: máy chấm bảo xong là hủy ngay; máy chấm chết thì hủy hết', async () => {
  let discarded = 0;
  const stuck = (): Room => ({ run: async () => new ReadableStream(), ended: () => new Promise(() => undefined), discard: async () => { discarded++; } }), { foreman, lines, stop } = make({}, stuck);
  await foreman.wake();
  lines[0]!.push('{"open":1}\n{"open":2}\n{"open":3}\n');
  await settle();
  lines[0]!.push('{"done":2}\n');
  await settle();
  assert.equal(discarded, 1);
  stop();
  await settle();
  assert.equal(discarded, 3);
});
test('log không có địa chỉ cơ sở dữ liệu', async () => {
  const { foreman, log } = make();
  await foreman.wake();
  assert.ok(log.length > 0 && !JSON.stringify(log).includes('bi-mat'));
});
