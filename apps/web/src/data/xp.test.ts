/** XP đi qua API giả: gửi lượt trả lời, nộp bài thực hành, tải lại trang. Công thức có kiểm thử riêng ở packages/scoring. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { type Course, lessonFinishSchema, progressSchema, submissionSchema, type StepAttempt, type TheoryLesson, xpGainSchema } from 'contracts';
import { createFakeApi } from './fake.ts';
import { dayOf } from './streak.ts';

const KEY = 'mybirobot.ban-duyet', LESSON = 'thcs.c2.b2', LAB = 'thcs.c5.b2';
const load = <T>(path: string): T => JSON.parse(readFileSync(new URL(`../../../../content/${path}.json`, import.meta.url), 'utf8')) as T;
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => { store.set(key, value); } } });

const open = () => createFakeApi({ version: 'v1', course: async (level) => load<Course>(`course.${level}`), lesson: async (id) => load<TheoryLesson>(`lessons/${id}`), verify: () => Promise.reject(new Error('không dùng')) });
const { steps } = load<TheoryLesson>(`lessons/${LESSON}`), guess = steps.find((step) => step.guess)!, choice = steps.find((step) => !step.guess && 'choice' in step.answer)!;
const answer = (stepId: string, correct = true, usedHint = false): StepAttempt => ({ stepId, answer: 0, correct, usedHint, at: new Date().toISOString() });
const start = (learned: object = { 'hamy.8a': { done: {}, steps: {} } }): void => { store.set(KEY, JSON.stringify({ user: 'hamy.8a', settings: {}, learned })); };
beforeEach(() => start());

test('học sinh mới có 0 XP, trả lời đúng thì cộng và tải lại trang vẫn còn', async () => {
  const api = open();
  assert.equal((await api.progress()).xp, 0);
  assert.deepEqual(xpGainSchema.parse(await api.sendAttempts(LESSON, [answer(guess.id)])), { worth: 5, gained: 5, xp: 5 });
  assert.deepEqual(await api.sendAttempts(LESSON, [answer(choice.id)]), { worth: 10, gained: 10, xp: 15 });
  assert.equal(progressSchema.parse(await open().progress()).xp, 15);
});
test('sai thì chưa có XP, đúng sau đó còn một nửa, học lại chỉ cộng phần hơn', async () => {
  const api = open(), gains: number[] = [];
  for (const attempt of [answer(choice.id, false), answer(choice.id), answer(choice.id), answer(choice.id)]) gains.push((await api.sendAttempts(LESSON, [attempt])).gained);
  assert.deepEqual(gains, [0, 5, 5, 0]);
});
test('gửi dồn một lô cho cùng kết quả như gửi từng lượt', async () => {
  assert.deepEqual(await open().sendAttempts(LESSON, [answer(guess.id, false), answer(choice.id, false), answer(choice.id)]), { worth: 8, gained: 8, xp: 8 });
});
test('bài thực hành: mỗi sao mới 20 XP, nộp lại kém hơn thì không cộng cũng không trừ', async () => {
  const api = open(), payload = { kind: 'lab2d', mode: 'sliders', weights: { up: 1, spin: 0, force: 0 } } as const, gains: number[] = [];
  for (const stars of [0, 2, 1, 3]) gains.push(submissionSchema.parse(await api.submitLab(LAB, payload, stars)).gained);
  assert.deepEqual(gains, [0, 40, 0, 20]);
  assert.equal((await api.progress()).xp, 60);
});
test('XP ghi theo ngày để sau này tính theo tuần', async () => {
  start({ 'hamy.8a': { done: {}, steps: {}, days: [], attempts: {}, xp: { '2026-12-01': 30 } } });
  assert.equal((await open().sendAttempts(LESSON, [answer(choice.id)])).xp, 40);
  assert.deepEqual(JSON.parse(store.get(KEY)!).learned['hamy.8a'].xp, { '2026-12-01': 30, [dayOf(new Date())]: 10 });
});
test('tiến độ lưu từ bản web cũ, chưa có XP, vẫn dùng được', async () => {
  start({ 'hamy.8a': { done: { [LAB]: 2 }, steps: {} } });
  const api = open();
  assert.equal((await api.progress()).xp, 0);
  assert.equal((await api.sendAttempts(LESSON, [answer(choice.id)])).xp, 10);
});

const skip = (stepId: string): StepAttempt => ({ ...answer(stepId, false), answer: null }), required = steps.filter((step) => !step.guess);
/** Lộ trình tới ngay trước bài LESSON. */
const upTo = (): object => { const ids = load<Course>('course.thcs').chapters.flatMap(({ lessons }) => lessons.map(({ id }) => id)); return { 'hamy.8a': { done: Object.fromEntries(ids.slice(0, ids.indexOf(LESSON)).map((id) => [id, null])), steps: {} } }; };
test('ôn lại bài đã xong: số trên màn vẫn có, XP thật không đổi', async () => {
  start({ 'hamy.8a': { done: { [LESSON]: null }, steps: {} } });
  assert.deepEqual(await open().sendAttempts(LESSON, [answer(choice.id)]), { worth: 10, gained: 0, xp: 0 });
});
test('bỏ qua hết thì chưa qua bài, làm lại đủ điểm thì qua và mở bài sau', async () => {
  start(upTo());
  const api = open();
  assert.deepEqual(await api.sendAttempts(LESSON, steps.map(({ id }) => skip(id))), { worth: 0, gained: 0, xp: 0 });
  const failed = lessonFinishSchema.parse(await api.completeLesson(LESSON));
  assert.deepEqual(failed.redo, required.map(({ id }) => id));
  assert.deepEqual([failed.progress.next?.lessonId, failed.progress.next?.stepIndex], [LESSON, 1], 'vào lại thì ở câu đầu tiên phải làm lại');
  await api.sendAttempts(LESSON, required.map(({ id }) => answer(id)));
  const passed = await api.completeLesson(LESSON);
  assert.deepEqual([passed.redo, passed.progress.lessons[LESSON]?.status], [[], 'done']);
  assert.notEqual(passed.progress.next?.lessonId, LESSON);
});
test('trang đang hiện một học sinh mà bạn khác đã đăng nhập: mọi việc ghi và đọc đều bị từ chối, không đụng tới bạn kia', async () => {
  start(upTo());
  let shown: string | undefined;
  const api = createFakeApi({ version: 'v1', course: async (level) => load<Course>(`course.${level}`), lesson: async (id) => load<TheoryLesson>(`lessons/${id}`), verify: () => Promise.reject(new Error('không dùng')) }, () => shown);
  assert.equal((await api.progress()).xp, 0, 'chưa biết đang hiện ai thì không chặn');
  shown = 'minhan.5a';
  const saved = store.get(KEY), refused = { code: 'UNAUTHENTICATED' };
  for (const act of [
    () => api.sendAttempts(LESSON, [answer(choice.id)]), () => api.saveStep(LESSON, 1), () => api.completeLesson(LESSON), () => api.submitLab(LAB, { kind: 'lab2d', mode: 'sliders', weights: { up: 1, spin: 0, force: 0 } }, 3),
    () => api.saveSettings({ theme: 'light' }), () => api.changePassword({ current: 'x', next: '12345678' }), () => api.progress(), () => api.rank(),
  ]) await assert.rejects(act, refused);
  assert.equal(store.get(KEY), saved);
  shown = 'hamy.8a';
  assert.equal((await api.sendAttempts(LESSON, [answer(choice.id)])).gained, 10, 'đúng người quay lại thì ghi được ngay');
});
test('bỏ qua câu rồi sang câu sau cùng lúc: giữ được cả lượt bỏ qua lẫn bước đang dở', async () => {
  start(upTo());
  const api = open();
  await Promise.all([api.sendAttempts(LESSON, [skip(steps[0]!.id)]), api.saveStep(LESSON, 1)]);
  assert.deepEqual((await api.progress()).next, { lessonId: LESSON, stepIndex: 1, steps: steps.length, skipped: [steps[0]!.id] });
});
