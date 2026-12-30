import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Feedback } from 'contracts';
import worker from './worker.ts';

const GOOD: Feedback = { kind: 'bug', role: 'tester', text: 'Nút Chạy bấm không ăn.\nThử hai lần rồi.', screen: 'Thi chạy', detail: 'Về đích 8 mét', address: '/playground/choi/race', device: '1280x800, Chrome' };
interface Letter { subject: string; text: string }
const MAIL_URL = 'https://script.google.com/macros/s/bi-mat/exec';
/** Đóng giả Google: nhận thư, trả lời answer. */
function stage({ answer = () => new Response('ok'), open = true, url = MAIL_URL as string | undefined } = {}) {
  const sent: Letter[] = [], env = { ASSETS: { fetch: async () => new Response('trang') }, LIMIT: { limit: async () => ({ success: open }) }, ...(url && { MAIL_URL: url }) };
  globalThis.fetch = (async (to: string, { body }: { body: string }) => { assert.equal(to, MAIL_URL); sent.push(JSON.parse(body)); return answer(); }) as unknown as typeof fetch;
  const post = (body: unknown, headers: Record<string, string> = { origin: 'https://demo.a.vn' }, method = 'POST', path = '/api/v1/feedback') => worker.fetch(new Request(`https://demo.a.vn${path}`, { method, headers, ...(method === 'POST' && { body: typeof body === 'string' ? body : JSON.stringify(body) }) }), env);
  return { sent, post };
}
test('góp ý đúng khuôn thì thành một lá thư, nói rõ loại, người gửi và màn', async () => {
  const { sent, post } = stage();
  assert.equal((await post(GOOD)).status, 204);
  assert.deepEqual([sent.length, sent[0]!.subject], [1, '[MyBiRobot] Lỗi: Thi chạy']);
  assert.match(sent[0]!.text, /^Nút Chạy bấm không ăn\.\nThử hai lần rồi\.\n[\s\S]*Người gửi: Người thử\n[\s\S]*\/playground\/choi\/race/);
});
test('sai khuôn, quá dài, từ trang khác, sai cách gọi, gửi dồn dập: không gửi thư', async () => {
  const { sent, post } = stage();
  for (const bad of ['', '{', { ...GOOD, text: '  ' }, { ...GOOD, kind: 'khac' }, { ...GOOD, to: 'ai-do@c.vn' }, { ...GOOD, text: 'a'.repeat(2001) }, 'a'.repeat(20_000)]) assert.equal((await post(bad)).status, 400);
  assert.equal((await post(GOOD, {})).status, 403);
  assert.equal((await post(GOOD, { origin: 'https://la.vn' })).status, 403);
  assert.equal((await post(null, {}, 'GET')).status, 405);
  assert.equal((await post(null, {}, 'GET', '/api/v1/me')).status, 404);
  assert.equal(sent.length, 0);
  const busy = stage({ open: false });
  assert.equal((await busy.post(GOOD)).status, 429);
});
test('tiêu đề không bị chèn dòng mới; ngoài /api/ thì phát tệp', async () => {
  const { sent, post } = stage();
  await post({ ...GOOD, screen: 'A\r\nBcc: x@y.vn' });
  assert.ok(!/[\r\n]/.test(sent[0]!.subject));
  assert.equal(await (await post(null, {}, 'GET', '/lo-trinh')).text(), 'trang');
});
test('thư chưa đi thì phải báo hỏng, để web giữ nội dung lại; log không lộ góp ý hay địa chỉ bí mật', async (t) => {
  const log = t.mock.method(console, 'error', () => undefined);
  // Google báo lỗi bằng một trang chữ, mã vẫn là 200.
  const bad: Parameters<typeof stage>[0][] = [{ answer: () => new Response('<html>Lỗi quyền truy cập</html>') }, { answer: () => new Response('ok', { status: 500 }) }, { answer: () => { throw new TypeError('mất mạng'); } }, { url: '' }];
  for (const one of bad) assert.equal((await stage(one).post(GOOD)).status, 502);
  const lines = log.mock.calls.map(({ arguments: [line] }) => String(line)).join('\n');
  assert.equal(log.mock.callCount(), bad.length);
  assert.ok(!lines.includes('bi-mat') && !lines.includes('bấm không ăn'), lines);
});
