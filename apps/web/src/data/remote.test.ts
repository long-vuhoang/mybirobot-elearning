/** Gọi máy chủ và hàng chờ khi mạng hỏng đủ kiểu. Máy chủ ở đây là một hàm; chạy với máy chủ thật ở apps/web/tests/server. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import type { Progress, StepAttempt, TheoryLesson } from 'contracts';
import { Unreachable } from './api.ts';
import { type Item, type Lock, memoryShelf, type Shelf } from './outbox.ts';
import { createRemoteApi, type Remote } from './remote.ts';

const LESSON = 'thcs.c2.b2', lesson = JSON.parse(readFileSync(new URL(`../../../../content/lessons/${LESSON}.json`, import.meta.url), 'utf8')) as TheoryLesson;
const choice = lesson.steps.find((step) => !step.guess && 'choice' in step.answer)!;
let tick = 0;
const answer = (correct = true, stepId = choice.id): StepAttempt => ({ stepId, answer: 0, correct, usedHint: false, at: new Date(1_800_000_000_000 + ++tick).toISOString() });
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => { store.set(key, value); }, removeItem: (key: string) => { store.delete(key); } } });

type Call = { method: string; path: string; user: string | null; key: string | null; body: any };
type Answer = Response | 'mất mạng' | 'mất câu trả lời';
const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const refusal = (status: number, code: string): Response => json({ error: { code, message: code } }, status);
const GAIN = { worth: 10, gained: 10, xp: 10 };

/** Khóa thật: mỗi lúc một việc, dùng chung giữa các tab. */
function sharedLock(): Lock { let turn: Promise<void> = Promise.resolve(); return (work) => { const mine = turn.then(work); turn = mine.catch(() => undefined); return mine; }; }
let calls: Call[], arrived: Call[], waiting: boolean[], caughtUp: number, viewer: string | undefined, reply: (call: Call) => Answer, shelf: Shelf, lock: Lock;
const openTab = (): Remote => createRemoteApi({
  viewer: () => viewer, lesson: async () => lesson, known: () => ({ xp: 100, lessons: {} }) as unknown as Progress, shelf, lock,
  onWaiting: (_, now) => { waiting.push(now); }, onCaughtUp: () => { caughtUp++; },
  fetch: async (url, init) => {
    const headers = new Headers(init!.headers), call = { method: init!.method!, path: String(url).replace('/api/v1', ''), user: headers.get('x-user-id'), key: headers.get('idempotency-key'), body: init!.body ? JSON.parse(String(init!.body)) : undefined };
    calls.push(call);
    const result = reply(call);
    if (result !== 'mất mạng') arrived.push(call);
    if (typeof result === 'string') throw new TypeError('Failed to fetch');
    return result;
  },
});
const left = async (user = 'my'): Promise<string[]> => (await shelf.list(user)).sort((a, b) => a.order - b.order).map(({ job }) => job.kind);
const settle = (): Promise<void> => new Promise((resolve) => { setTimeout(resolve, 5); });
beforeEach(() => { calls = []; arrived = []; waiting = []; caughtUp = 0; viewer = 'my'; reply = () => json(GAIN); shelf = memoryShelf(); lock = sharedLock(); store.clear(); });

test('có mạng: gửi kèm người đang học và khóa, trả đúng số của máy chủ, hàng chờ trống', async () => {
  assert.deepEqual(await openTab().sendAttempts(LESSON, [answer()]), GAIN);
  assert.deepEqual([calls[0]!.path, calls[0]!.user, /^[\w-]{1,100}$/.test(calls[0]!.key!)], [`/me/lessons/${LESSON}/attempts`, 'my', true]);
  assert.deepEqual(await left(), []);
});
test('mất mạng giữa bài: không ném lỗi, số XP vẫn nhảy, sai rồi đúng thì một nửa; có mạng thì gửi đúng thứ tự', async () => {
  reply = () => 'mất mạng';
  const api = openTab(), sent = [answer(false), answer()];
  assert.deepEqual(await api.sendAttempts(LESSON, [sent[0]!]), { worth: 0, gained: 0, xp: 100 });
  assert.deepEqual(await api.sendAttempts(LESSON, [sent[1]!]), { worth: 5, gained: 5, xp: 105 });
  assert.equal(waiting.at(-1), true);
  reply = () => json(GAIN);
  api.wake('my');
  await settle();
  assert.deepEqual(arrived.map(({ body }) => body.attempts[0].at), sent.map(({ at }) => at));
  assert.deepEqual([await left(), waiting.at(-1), caughtUp], [[], false, 1]);
});
test('mạng trường chen trang đăng nhập wifi, máy chủ lỗi 500, JSON bị cắt: đều là chưa gửi được, vẫn giữ trong hàng', async () => {
  for (const broken of [() => new Response('<html>wifi</html>', { headers: { 'content-type': 'text/html' } }), () => refusal(500, 'INTERNAL'), () => json(null, 502), () => new Response('{"wor', { headers: { 'content-type': 'application/json' } }), () => new Response('Bad gateway', { status: 502 })]) {
    reply = broken;
    assert.equal((await openTab().sendAttempts(LESSON, [answer()])).worth, 10);
  }
  assert.equal((await left()).length, 5);
});
test('máy chủ nhận rồi nhưng câu trả lời bị mất: gửi lại đúng khóa cũ', async () => {
  let first = true;
  reply = () => { if (!first) return json(GAIN); first = false; return 'mất câu trả lời'; };
  const api = openTab(), one = answer();
  await api.sendAttempts(LESSON, [one]);
  assert.deepEqual(await api.sendAttempts(LESSON, [one]), GAIN, 'gửi lại cùng một lượt thì không xếp thành hai việc');
  assert.equal(new Set(arrived.map(({ key }) => key)).size, 1);
});
test('máy chủ từ chối hẳn một việc: báo lỗi việc đó, không chặn những việc phía sau', async () => {
  reply = () => 'mất mạng';
  const api = openTab(), bad = answer();
  await api.sendAttempts(LESSON, [bad]);
  await api.sendAttempts(LESSON, [answer()]);
  reply = ({ body }) => (body.attempts[0].at === bad.at ? refusal(400, 'INVALID') : json(GAIN));
  api.wake('my');
  await settle();
  assert.deepEqual([await left(), arrived.length], [[], 2]);
  reply = () => refusal(403, 'LOCKED');
  await assert.rejects(api.sendAttempts(LESSON, [answer()]), { code: 'LOCKED' });
  assert.deepEqual(await left(), []);
});
test('đã đăng xuất: ném lỗi để màn học báo, câu trả lời vẫn còn, không hiện dấu hiệu chờ mạng', async () => {
  reply = () => refusal(401, 'UNAUTHENTICATED');
  const api = openTab(), one = answer();
  await assert.rejects(api.sendAttempts(LESSON, [one]), { code: 'UNAUTHENTICATED' });
  assert.deepEqual([await left(), waiting.at(-1)], [['attempt'], false]);
  reply = () => json(GAIN);
  assert.deepEqual(await api.sendAttempts(LESSON, [one]), GAIN);
  assert.equal(arrived.filter(({ key }) => key).length, 2, 'một lần bị từ chối, một lần được nhận');
});
test('máy dùng chung: việc của bạn trước không bao giờ gửi bằng tên bạn sau', async () => {
  reply = () => 'mất mạng';
  const api = openTab();
  await api.sendAttempts(LESSON, [answer()]);
  viewer = 'an';
  reply = () => json(GAIN);
  api.wake('an');
  api.wake('my');
  await api.sendAttempts(LESSON, [answer()]);
  assert.deepEqual([arrived.map(({ user }) => user), await left('my'), await left('an')], [['an'], ['attempt'], []]);
  viewer = 'my';
  api.wake('my');
  await settle();
  assert.equal(arrived.at(-1)!.user, 'my');
});
test('câu đang dở: mất mạng thì chỉ nhớ câu mới nhất; câu mới thay vào đúng lúc đang gửi thì không bị xóa nhầm', async () => {
  reply = () => 'mất mạng';
  const api = openTab();
  for (const step of [1, 2, 3]) await assert.rejects(api.saveStep(LESSON, step), Unreachable);
  assert.deepEqual(await left(), ['step']);
  reply = ({ body }) => { if (body.stepIndex === 3) void shelf.put({ id: `my|cau|${LESSON}`, user: 'my', order: Date.now() + 1e6, job: { kind: 'step', lessonId: LESSON, stepIndex: 4 } } satisfies Item); return new Response(null, { status: 204 }); };
  api.wake('my');
  await settle();
  assert.deepEqual(arrived.map(({ body }) => body.stepIndex), [3, 4]);
});
test('hoàn thành bài: chờ mọi lượt trả lời tới trước; mất mạng thì báo, và tự hoàn thành khi có mạng', async () => {
  reply = () => 'mất mạng';
  const api = openTab();
  await api.sendAttempts(LESSON, [answer()]);
  await assert.rejects(api.completeLesson(LESSON), Unreachable);
  await assert.rejects(api.completeLesson(LESSON), Unreachable);
  assert.deepEqual(await left(), ['attempt', 'complete']);
  reply = ({ path }) => json(path.endsWith('complete') ? { redo: [], progress: {} } : GAIN);
  assert.deepEqual(await api.completeLesson(LESSON), { redo: [], progress: {} });
  assert.deepEqual(arrived.map(({ path }) => path.split('/').at(-1)), ['attempts', 'complete']);
});
test('hai tab chung một hàng chờ: mỗi việc chỉ gửi một lần, cả hai tab đều nhận được câu trả lời', async () => {
  const [one, two] = [openTab(), openTab()];
  assert.deepEqual(await Promise.all([one.sendAttempts(LESSON, [answer()]), two.sendAttempts(LESSON, [answer()]), one.sendAttempts(LESSON, [answer()])]), [GAIN, GAIN, GAIN]);
  assert.equal(new Set(arrived.map(({ key }) => key)).size, 3);
  assert.deepEqual(await left(), []);
});
test('bộ nhớ trang không bỏ được việc đã gửi: không gửi đi gửi lại mãi', async () => {
  const real = shelf;
  shelf = { ...real, remove: async () => undefined };
  await openTab().sendAttempts(LESSON, [answer()]);
  assert.equal(arrived.length, 1);
});
test('chưa có mạng thì tự thử lại, thưa dần', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  reply = () => 'mất mạng';
  const pass = async (ms: number): Promise<number> => { const before = calls.length; t.mock.timers.tick(ms); for (let i = 0; i < 50; i++) await Promise.resolve(); return calls.length - before; };
  await openTab().sendAttempts(LESSON, [answer()]);
  assert.deepEqual([await pass(4900), await pass(100), await pass(5000), await pass(5000)], [0, 1, 0, 1]);
});

test('nộp bài mà mất câu trả lời: bấm nộp lại đúng bài đó thì cùng khóa, đổi bài thì khóa khác', async () => {
  const api = openTab(), payload = { kind: 'lab3d', mode: 'code', code: 'a' } as const;
  reply = () => 'mất câu trả lời';
  await assert.rejects(api.submitLab('x', payload, 1), Unreachable);
  reply = () => json({ id: '1' }, 202);
  await api.submitLab('x', payload, 1);
  await api.submitLab('x', payload, 1);
  await api.submitLab('x', { ...payload, code: 'b' }, 1);
  const keys = arrived.map(({ key }) => key);
  assert.equal(keys[0], keys[1]);
  assert.equal(new Set(keys).size, 3, 'nộp xong rồi nộp nữa là một lần nộp mới');
});
test('hỏi ai đang đăng nhập thì không kèm người đang hiện, nếu không sẽ không biết bạn khác đã vào', async () => {
  reply = () => json({ id: 'an' });
  assert.deepEqual(await openTab().me(), { id: 'an' });
  assert.equal(calls[0]!.user, null);
  reply = () => refusal(401, 'UNAUTHENTICATED');
  assert.equal(await openTab().me(), null);
  reply = () => 'mất mạng';
  await assert.rejects(openTab().me(), Unreachable);
});
test('đăng xuất lúc mất mạng: có mạng thì đăng xuất nốt trước khi cho ai vào', async () => {
  reply = () => 'mất mạng';
  await openTab().logout();
  await assert.rejects(openTab().me(), Unreachable);
  reply = ({ path }) => (path === '/auth/logout' ? new Response(null, { status: 204 }) : json({ id: 'my' }));
  assert.equal(await openTab().me(), null);
  assert.deepEqual(await openTab().me(), { id: 'my' }, 'chỉ đăng xuất nốt một lần');
});

const OPINION = { fit: 'right', liking: 'like', more: 'yes', helps: 'a_lot' } as const;
test('phiếu ý kiến lúc mất mạng: không báo lỗi cho em, nằm trong hàng, có mạng thì tự gửi rồi biến khỏi máy', async () => {
  reply = () => 'mất mạng';
  await openTab().sendOpinion('thcs.c1', OPINION);
  assert.deepEqual(await left(), ['opinion']);
  reply = () => new Response(null, { status: 204 });
  openTab().wake('my');
  await settle();
  const sent = arrived.at(-1)!;
  assert.deepEqual([sent.method, sent.path, sent.body, await left()], ['POST', '/me/chapters/thcs.c1/opinion', { opinion: OPINION }, []]);
});
test('thầy cô vừa tắt phiếu: bỏ phiếu đó đi, không báo lỗi, không chặn việc gửi phía sau', async () => {
  reply = ({ path }) => (path.endsWith('/opinion') ? refusal(403, 'FORBIDDEN') : json(GAIN));
  const tab = openTab();
  await tab.sendOpinion('thcs.c1', null);
  await tab.sendAttempts(LESSON, [answer()]);
  assert.deepEqual([await left(), arrived.map(({ path }) => path.split('/').at(-1))], [[], ['opinion', 'attempts']]);
});
