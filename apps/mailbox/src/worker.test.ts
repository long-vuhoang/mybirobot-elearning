import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Feedback } from 'contracts';
import worker from './worker.ts';

const GOOD: Feedback = { kind: 'bug', role: 'tester', text: 'Nút Chạy bấm không ăn.\nThử hai lần rồi.', screen: 'Thi chạy', detail: 'Về đích 8 mét', address: '/playground/choi/race', device: '1280x800, Chrome' };
interface Letter { from: string; to: string; subject: string; text: string }
function stage({ fails = false, open = true } = {}) {
  const sent: Letter[] = [], env = { ASSETS: { fetch: async () => new Response('trang') }, MAIL: { send: async (letter: Letter) => { if (fails) throw Object.assign(new Error('x'), { code: 'E_RECIPIENT_NOT_ALLOWED' }); sent.push(letter); } }, LIMIT: { limit: async () => ({ success: open }) }, FROM: 'gop-y@a.vn', TO: 'chu@b.vn' };
  const post = (body: unknown, headers: Record<string, string> = { origin: 'https://demo.a.vn' }, method = 'POST', path = '/api/v1/feedback') => worker.fetch(new Request(`https://demo.a.vn${path}`, { method, headers, ...(method === 'POST' && { body: typeof body === 'string' ? body : JSON.stringify(body) }) }), env);
  return { sent, post };
}
test('góp ý đúng khuôn thì thành một lá thư, nói rõ loại, người gửi và màn', async () => {
  const { sent, post } = stage();
  assert.equal((await post(GOOD)).status, 204);
  assert.deepEqual([sent.length, sent[0]!.to, sent[0]!.from, sent[0]!.subject], [1, 'chu@b.vn', 'gop-y@a.vn', '[MyBiRobot] Lỗi: Thi chạy']);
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
test('tiêu đề không bị chèn dòng mới; Cloudflare từ chối thì báo hỏng để web giữ nội dung lại; ngoài /api/ thì phát tệp', async () => {
  const { sent, post } = stage();
  await post({ ...GOOD, screen: 'A\r\nBcc: x@y.vn' });
  assert.ok(!/[\r\n]/.test(sent[0]!.subject));
  assert.equal((await stage({ fails: true }).post(GOOD)).status, 502);
  assert.equal(await (await post(null, {}, 'GET', '/lo-trinh')).text(), 'trang');
});
