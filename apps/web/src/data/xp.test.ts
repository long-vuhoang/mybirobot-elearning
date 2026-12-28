/** XP đi qua API giả: gửi lượt trả lời, nộp bài thực hành, tải lại trang. Công thức có kiểm thử riêng ở packages/scoring. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { type Course, progressSchema, submissionSchema, type StepAttempt, type TheoryLesson, xpGainSchema } from 'contracts';
import { createFakeApi } from './fake.ts';
import { dayOf } from './streak.ts';

const KEY = 'mybirobot.ban-duyet', LESSON = 'thcs.c2.b2', LAB = 'thcs.c5.b2';
const load = <T>(path: string): T => JSON.parse(readFileSync(new URL(`../../../../content/${path}.json`, import.meta.url), 'utf8')) as T;
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => { store.set(key, value); } } });

const open = () => createFakeApi({ version: 'v1', course: async (level) => load<Course>(`course.${level}`), lesson: async (id) => load<TheoryLesson>(`lessons/${id}`) });
const { steps } = load<TheoryLesson>(`lessons/${LESSON}`), guess = steps.find((step) => step.guess)!, choice = steps.find((step) => !step.guess && 'choice' in step.answer)!;
const answer = (stepId: string, correct = true, usedHint = false): StepAttempt => ({ stepId, answer: 0, correct, usedHint, at: new Date().toISOString() });
const start = (learned: object = {}): void => { store.set(KEY, JSON.stringify({ user: 'hamy.8a', settings: {}, learned })); };
beforeEach(() => start());

test('học sinh mới có 0 XP, trả lời đúng thì cộng và tải lại trang vẫn còn', async () => {
  const api = open();
  assert.equal((await api.progress()).xp, 0);
  assert.deepEqual(xpGainSchema.parse(await api.sendAttempts(LESSON, [answer(guess.id)])), { gained: 5, xp: 5 });
  assert.deepEqual(await api.sendAttempts(LESSON, [answer(choice.id)]), { gained: 10, xp: 15 });
  assert.equal(progressSchema.parse(await open().progress()).xp, 15);
});
test('sai thì chưa có XP, đúng sau đó còn một nửa, học lại chỉ cộng phần hơn', async () => {
  const api = open(), gains: number[] = [];
  for (const attempt of [answer(choice.id, false), answer(choice.id), answer(choice.id), answer(choice.id)]) gains.push((await api.sendAttempts(LESSON, [attempt])).gained);
  assert.deepEqual(gains, [0, 5, 5, 0]);
});
test('gửi dồn một lô cho cùng kết quả như gửi từng lượt', async () => {
  assert.deepEqual(await open().sendAttempts(LESSON, [answer(guess.id, false), answer(choice.id, false), answer(choice.id)]), { gained: 8, xp: 8 });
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
