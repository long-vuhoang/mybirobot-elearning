import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answer as answerOf, type Env } from './gate.ts';

const later: Promise<unknown>[] = [], answer = (request: Request, env: Env): Promise<Response> => answerOf(request, env, { waitUntil: (work) => { later.push(work); } });
interface Seen { files: string[]; api: string[]; keys: string[]; hints: unknown[] }
const open = (more: Partial<Env> = {}, api = async (_: Request): Promise<Response> => new Response('{}')): { env: Env; seen: Seen } => {
  const seen: Seen = { files: [], api: [], keys: [], hints: [] };
  const limiter = (name: string) => ({ limit: async ({ key }: { key: string }) => { seen.keys.push(`${name} ${key}`); return { success: true }; } });
  return { seen, env: {
    ASSETS: { fetch: async (request) => { seen.files.push(new URL(request.url).pathname); return new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } }); } },
    API: { idFromName: (name) => name, get: (_, options) => { seen.hints.push(options?.locationHint); return { fetch: (request) => { seen.api.push(`${request.method} ${new URL(request.url).pathname}`); return api(request); } }; } },
    LOGIN_LIMIT: limiter('đăng nhập'), API_LIMIT: limiter('api'), ...more,
  } };
};
const ask = (path: string, init: RequestInit = {}): Request => new Request(`https://hoc.vi-du${path}`, init), HTML = { headers: { accept: 'text/html,application/xhtml+xml,*/*;q=0.8' } };
const code = async (response: Response): Promise<string> => ((await response.json()) as { error: { code: string } }).error.code;

test('mở thẳng một màn bất kỳ thì được trang chủ, kể cả mã bài có dấu chấm', async () => {
  const { env, seen } = open();
  for (const path of ['/lo-trinh', '/hoc/thpt.c4.b4', '/quan-tri/lop']) assert.equal((await answer(ask(path, HTML), env)).status, 200);
  assert.deepEqual(seen, { files: ['/', '/', '/'], api: [], keys: [], hints: [] });
});

test('tệp thiếu là 404 và không được lưu, để máy còn mở bản cũ không giữ nhầm trang chủ thay cho tệp', async () => {
  const { env, seen } = open();
  for (const path of ['/assets/index-cu.js', '/content/khong.json', '/student/khong.js']) {
    const response = await answer(ask(path, { headers: { accept: '*/*' } }), env);
    assert.deepEqual([response.status, response.headers.get('cache-control'), await code(response)], [404, 'no-store', 'NOT_FOUND']);
  }
  assert.equal((await answer(ask('/lo-trinh', { method: 'POST', ...HTML }), env)).status, 404);
  assert.deepEqual(seen.files, []);
});

test('đăng nhập và phần còn lại đếm hạn mức riêng, theo địa chỉ Cloudflare báo chứ không theo tiêu đề người gọi tự ghi', async () => {
  const { env, seen } = open(), headers = { 'cf-connecting-ip': '203.0.113.7', 'x-forwarded-for': '1.2.3.4' };
  await answer(ask('/api/v1/auth/login', { method: 'POST', headers }), env);
  await answer(ask('/api/v1/me', { headers }), env);
  assert.deepEqual(seen.keys, ['đăng nhập 203.0.113.7', 'api 203.0.113.7']);
  assert.deepEqual([seen.api, seen.hints], [['POST /api/v1/auth/login', 'GET /api/v1/me'], ['apac', 'apac']]);
});

test('quá hạn mức thì 429 đúng khuôn, và không đụng tới API', async () => {
  const { env, seen } = open({ API_LIMIT: { limit: async () => ({ success: false }) } }), response = await answer(ask('/api/v1/me'), env);
  assert.deepEqual([response.status, response.headers.get('retry-after'), await code(response), seen.api], [429, '60', 'RATE_LIMITED', []]);
});

test('không gọi được API thì 503, để web giữ bài trong máy và tự gửi lại', async () => {
  const { env } = open({}, async () => { throw new Error('đứt'); }), response = await answer(ask('/api/v1/me'), env);
  assert.deepEqual([response.status, response.headers.get('retry-after'), await code(response)], [503, '5', 'INTERNAL']);
});

test('nộp bài hay hỏi lại bài chờ chấm thì đánh thức máy chấm; việc khác và bài bị từ chối thì không', async () => {
  let wakes = 0, status = 200;
  const { env } = open({ GRADER: { idFromName: (name) => name, get: () => ({ wake: async () => { wakes++; } }) } }, async () => new Response('{}', { status }));
  await answer(ask('/api/v1/me/lessons/thcs.c1.b3/submissions', { method: 'POST' }), env);
  await answer(ask('/api/v1/me/submissions/0b1f'), env);
  assert.equal(wakes, 2);
  await answer(ask('/api/v1/me/progress'), env);
  await answer(ask('/api/v1/me/lessons/thcs.c1.b3/attempts', { method: 'POST' }), env);
  status = 403;
  await answer(ask('/api/v1/me/lessons/thcs.c1.b3/submissions', { method: 'POST' }), env);
  assert.equal(wakes, 2);
});
test('máy chấm không bật được thì em vẫn nhận câu trả lời như thường', async () => {
  const { env } = open({ GRADER: { idFromName: (name) => name, get: () => ({ wake: async () => { throw new Error('hỏng'); } }) } });
  assert.equal((await answer(ask('/api/v1/me/lessons/thcs.c1.b3/submissions', { method: 'POST' }), env)).status, 200);
  await Promise.all(later);
});
