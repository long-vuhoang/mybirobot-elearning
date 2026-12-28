/** Robot của em qua API, trên PostgreSQL thật. Cần Docker hoặc TEST_DATABASE_URL. */
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { apiErrorSchema, type RobotLook, type RobotLooks, robotLooksSchema } from 'contracts';
import { createApp } from './app.ts';
import { openContent } from './content.ts';
import { addDemo, DEMO_PASSWORD } from './demo.ts';
import { openTestDb, type TestDb } from './testDb.ts';

const LOOK: RobotLook = { colors: { base: '#E5383B', left_knee: '#ffd93d' }, wear: { hat: 'santa' }, stickers: [{ kind: 'star', part: 'base', at: [0.1, 0, 0.05], normal: [1, 0, 0], size: 0.075, spin: 0.1 }], strokes: [{ part: 'base', color: null, size: 0.013, path: [100, -20, 5, 100, 0, 0] }] };
let db: TestDb, app: ReturnType<typeof createApp>, cookie: string;
before(async () => { db = await openTestDb(); app = createApp(db.sql, openContent({ drafts: true }), () => undefined); });
after(() => db?.close());
const call = async (method: string, path: string, body?: unknown, as = cookie): Promise<Response> => app.request(`/api/v1${path}`, { method, headers: { cookie: as ?? '', 'content-type': 'application/json' }, ...(body !== undefined && { body: JSON.stringify(body) }) });
const signIn = async (username: string): Promise<string> => (await call('POST', '/auth/login', { schoolCode: 'THU', username, password: DEMO_PASSWORD }, '')).headers.getSetCookie()[0]!.split(';')[0]!;
const mine = async (as = cookie): Promise<RobotLooks> => robotLooksSchema.parse(await (await call('GET', '/me/robots', undefined, as)).json());
const refused = async (response: Response, status: number, code: string): Promise<void> => { assert.deepEqual([response.status, apiErrorSchema.parse(await response.json()).error.code], [status, code]); };
beforeEach(async () => { await db.sql`truncate schools, login_tries cascade`; await addDemo(db.sql); cookie = await signIn('hamy.8a'); });

test('lưu rồi mở lại y như cũ, mỗi robot một bộ, lưu lần nữa thì thay; bạn khác không thấy', async () => {
  assert.deepEqual(await mine(), { biped: null, arms: null });
  assert.equal((await call('PUT', '/me/robots/biped', LOOK)).status, 204);
  assert.deepEqual(await mine(), { biped: LOOK, arms: null });
  const bare = { colors: {}, wear: {}, stickers: [], strokes: [] };
  await call('PUT', '/me/robots/arms', LOOK); await call('PUT', '/me/robots/biped', bare);
  assert.deepEqual(await mine(await signIn('hamy.8a')), { biped: bare, arms: LOOK });
  assert.deepEqual(await mine(await signIn('minhan.5a')), { biped: null, arms: null });
});
test('dữ liệu lạ, quá nhiều hoặc có mã độc thì từ chối, bộ cũ còn nguyên', async () => {
  await call('PUT', '/me/robots/biped', LOOK);
  const [sticker] = LOOK.stickers, [stroke] = LOOK.strokes;
  for (const bad of [{}, { ...LOOK, them: 1 }, { ...LOOK, colors: { base: 'red' } }, { ...LOOK, colors: { base: 'url(javascript:alert(1))' } }, { ...LOOK, colors: { '<b>': '#000000' } }, { ...LOOK, wear: { hat: '../../x' } }, { ...LOOK, stickers: [{ ...sticker, size: 9 }] }, { ...LOOK, stickers: [{ ...sticker, at: [1, 2] }] }, { ...LOOK, stickers: Array(61).fill(sticker) }, { ...LOOK, strokes: [{ ...stroke, path: [1, 2, 3] }] }, { ...LOOK, strokes: [{ ...stroke, path: [0.5, 0, 0, 0, 0, 0] }] }, { ...LOOK, strokes: [{ ...stroke, path: Array(6 * 4001).fill(1) }] }, { ...LOOK, colors: Object.fromEntries(Array.from({ length: 41 }, (_, i) => [`p${i}`, '#000000'])) }]) await refused(await call('PUT', '/me/robots/biped', bad), 400, 'INVALID');
  await refused(await call('PUT', '/me/robots/khac', LOOK), 404, 'NOT_FOUND');
  await refused(await call('GET', '/me/robots', undefined, ''), 401, 'UNAUTHENTICATED');
  assert.deepEqual((await mine()).biped, LOOK);
});
test('hai máy lưu cùng lúc: không lỗi, còn đúng một bộ', async () => {
  const other = { ...LOOK, wear: { hat: 'party' } }, statuses = (await Promise.all(Array.from({ length: 8 }, (_, i) => call('PUT', '/me/robots/biped', i % 2 ? LOOK : other)))).map(({ status }) => status);
  assert.deepEqual(new Set(statuses), new Set([204]));
  assert.equal((await db.sql`select 1 from robot_looks`).length, 1);
});
