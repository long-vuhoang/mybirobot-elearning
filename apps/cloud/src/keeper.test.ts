import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Box, Keeper } from './keeper.ts';

/** Container giả: bật xong phải chờ vài nhịp mới mở cổng, chết lúc nào tùy bài thử. */
function fakeBox({ slow = 2, images = { api: 'ban-1' } as Record<string, string>, dies = 0 } = {}) {
  const starts: string[] = [], signals: number[] = [], seen: { method: string; url: string; body: string }[] = [];
  let running = false, image = '', asks = 0, settle: { done(): void; fail(error: Error): void } | null = null, exited: Promise<void> = Promise.resolve(), broken = 0, deaths = dies;
  const box = {
    get running() { return running; }, images,
    start(options: { image: string }) { if (running) throw new Error('đang chạy rồi'); running = true; image = options.image; asks = 0; starts.push(options.image); exited = new Promise((done, fail) => { settle = { done, fail }; }); exited.catch(() => undefined); if (deaths > 0) { deaths--; queueMicrotask(() => { crash(1); }); } },
    monitor: () => exited,
    inspect: async () => (running ? { image } : null),
    signal(number: number) { signals.push(number); running = false; settle!.done(); },
    async destroy() { running = false; settle!.done(); },
    async setInactivityTimeout() { /* không đo ở đây */ },
    getTcpPort: () => ({ async fetch(what: string | Request) {
      if (!running) throw new Error('container không chạy');
      if (typeof what === 'string') { if (++asks <= slow) throw new Error('chưa mở cổng'); return new Response('{}'); }
      if (broken > 0) { broken--; throw new Error('đứt giữa chừng'); }
      seen.push({ method: what.method, url: what.url, body: await what.text() });
      if (what.url.endsWith('/rong') && what.headers.get('x-no-empty') === '1') return new Response('-', { headers: { 'x-empty-status': '204', 'content-type': 'text/plain', 'set-cookie': 'a=1' } });
      return new Response(`trả lời từ ${image}`);
    } }),
  } satisfies Box;
  const crash = (exitCode: number): void => { running = false; settle!.fail(Object.assign(new Error('chết'), { exitCode })); };
  return { box, starts, signals, seen, crash, breakNext: (times: number) => { broken = times; }, publish: (name: string) => { images.api = name; } };
}
/** Đồng hồ giả: chờ là nhảy tới luôn. */
function fakeTools() { let clock = 0; const lines: object[] = []; return { lines, skip: (ms: number) => { clock += ms; }, tools: { log: (line: object) => { lines.push(line); }, wait: async (ms: number) => { clock += ms; }, now: () => clock } }; }
const get = (path = '/api/v1/me'): Request => new Request(`https://web.vn${path}`), post = (body = '{}'): Request => new Request('https://web.vn/api/v1/x?a=1', { method: 'POST', body, headers: { 'content-type': 'application/json' } });
const make = (fake: ReturnType<typeof fakeBox>, clock = fakeTools()) => ({ keeper: new Keeper(fake.box, { DATABASE_URL: 'bi-mat' }, clock.tools), clock });

test('yêu cầu đầu tiên bật container, chờ mở cổng rồi mới chuyển vào; giữ nguyên đường dẫn, thân và cách gọi', async () => {
  const fake = fakeBox(), { keeper } = make(fake);
  assert.equal(await (await keeper.forward(post('{"b":2}')))!.text(), 'trả lời từ ban-1');
  assert.deepEqual([fake.starts, fake.seen], [['ban-1'], [{ method: 'POST', url: 'http://api/api/v1/x?a=1', body: '{"b":2}' }]]);
});
test('500 em vào cùng lúc khi container đang tắt: chỉ bật một lần', async () => {
  const fake = fakeBox({ slow: 5 }), { keeper } = make(fake), all = await Promise.all(Array.from({ length: 500 }, () => keeper.forward(get())));
  assert.deepEqual([all.every(Boolean), fake.starts.length], [true, 1]);
});
test('container chết: lần gọi sau tự bật lại', async () => {
  const fake = fakeBox(), { keeper } = make(fake);
  await keeper.forward(get());
  fake.crash(137);
  assert.ok(await keeper.forward(post()));
  assert.equal(fake.starts.length, 2);
});
test('đứt giữa chừng: xem dữ liệu thì tự gọi lại, ghi dữ liệu thì không, để khỏi làm hai lần', async () => {
  const fake = fakeBox(), { keeper } = make(fake);
  await keeper.forward(get());
  fake.breakNext(1);
  assert.ok(await keeper.forward(get()));
  fake.breakNext(1);
  assert.equal(await keeper.forward(post()), null);
  assert.equal(fake.seen.filter(({ method }) => method === 'POST').length, 0);
  assert.ok(await keeper.forward(post()), 'lần sau vẫn dùng được');
});
test('bật là chết, ví dụ sai địa chỉ cơ sở dữ liệu: báo hỏng nhanh, không bật liên tục, sửa xong thì chạy', async () => {
  const fake = fakeBox({ dies: 2 }), { keeper, clock } = make(fake);
  assert.deepEqual(await Promise.all(Array.from({ length: 50 }, () => keeper.forward(post()))), Array(50).fill(null));
  assert.equal(fake.starts.length, 1);
  assert.equal(await keeper.forward(post()), null);
  assert.equal(fake.starts.length, 1, 'đang nghỉ');
  clock.skip(4000);
  assert.equal(await keeper.forward(post()), null);
  clock.skip(4000);
  assert.ok(await keeper.forward(post()));
  assert.equal(fake.starts.length, 3);
});
test('mở cổng quá lâu thì thôi chờ', async () => {
  const fake = fakeBox({ slow: 1e6 }), { keeper } = make(fake);
  assert.equal(await keeper.forward(post()), null);
});
test('đăng bản mới lúc container cũ còn chạy: cho nó tắt êm rồi bật bản mới', async () => {
  const fake = fakeBox();
  await make(fake).keeper.forward(get());
  fake.publish('ban-2');
  assert.equal(await (await make(fake).keeper.forward(get()))!.text(), 'trả lời từ ban-2');
  assert.deepEqual([fake.starts, fake.signals], [['ban-1', 'ban-2'], [15]]);
  await make(fake).keeper.forward(get());
  assert.equal(fake.starts.length, 2, 'cùng bản thì để yên');
});
test('log không có địa chỉ cơ sở dữ liệu', async () => {
  const fake = fakeBox({ dies: 1 }), { keeper, clock } = make(fake);
  await keeper.forward(post());
  assert.ok(clock.lines.length > 0 && !JSON.stringify(clock.lines).includes('bi-mat'));
});
test('câu trả lời không thân: trong đường tới container thì có một chữ, ra tới trình duyệt vẫn là 204 trống, còn nguyên cookie', async () => {
  const fake = fakeBox(), { keeper } = make(fake), empty = (await keeper.forward(get('/api/v1/rong')))!;
  assert.deepEqual([empty.status, await empty.text(), empty.headers.get('x-empty-status'), empty.headers.get('content-type'), empty.headers.getSetCookie()], [204, '', null, null, ['a=1']]);
  const head = (await keeper.forward(new Request('https://web.vn/api/v1/me', { method: 'HEAD' })))!;
  assert.deepEqual([head.status, await head.text(), fake.seen.at(-1)!.method], [200, '', 'GET']);
});
test('gọi hỏng nhiều lần thì mỗi lần container chạy vẫn chỉ báo dừng một lần', async () => {
  const fake = fakeBox(), { keeper, clock } = make(fake);
  for (let i = 0; i < 5; i++) { await keeper.forward(get()); fake.breakNext(1); await keeper.forward(post()); }
  fake.crash(137);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(clock.lines.filter((line) => JSON.stringify(line).includes('chết với mã 137')).length, 1);
});
