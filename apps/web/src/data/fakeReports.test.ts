/** Số liệu bịa của bản dùng thử vẫn phải đúng khuôn và đúng luật như máy chủ, nếu không màn trông khác bản thật. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { classLearningSchema, type Course, effectSchema, opinionResultSchema, pollResultSchema, studentLearningSchema, type TheoryLesson } from 'contracts';
import { createFakeApi } from './fake.ts';
import { dayOf } from './streak.ts';

const KEY = 'mybirobot.ban-duyet', ROOM = '2026-2027-8A', LESSON = 'thcs.c1.b1';
const load = <T>(path: string): T => JSON.parse(readFileSync(new URL(`../../../../content/${path}.json`, import.meta.url), 'utf8')) as T;
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => { store.set(key, value); } } });
const open = () => createFakeApi({ version: 'v1', course: async (level) => load<Course>(`course.${level}`), lesson: async (id) => load<TheoryLesson>(`lessons/${id}`), verify: () => Promise.reject(new Error('không dùng')) });
const start = (more: object = {}): void => { store.set(KEY, JSON.stringify({ user: 'quantri', settings: {}, learned: {}, ...more })); };
beforeEach(() => start());

test('ba lớp mẫu: mọi màn đúng khuôn của hợp đồng, và các màn ra cùng một số', async () => {
  const api = open();
  for (const [classId, grade] of [['2026-2027-5A', 5], [ROOM, 8], ['2026-2027-11B', 11]] as const) {
    const room = classLearningSchema.parse(await api.classLearning(classId)), effect = effectSchema.parse(await api.effect({ classId })), whole = await api.effect({ year: '2026-2027', grade }), opinions = opinionResultSchema.array().parse(await api.opinions({ classId }));
    assert.deepEqual([effect.students, effect.signedIn, effect.rooms[0]!.watch], [room.pupils.length, room.pupils.filter(({ signedIn }) => signedIn).length, room.pupils.filter(({ watch }) => watch).length]);
    assert.deepEqual(whole, effect, 'khối chỉ có một lớp');
    assert.equal(new Set(room.pupils.map(({ displayName }) => displayName)).size, room.pupils.length, 'không bịa hai em trùng tên');
    for (const [i, { votes, counts }] of opinions.entries()) { assert.ok(votes <= effect.chapters[i]!.finished); if (counts) assert.deepEqual(Object.values(counts).map((ask) => Object.values(ask).reduce((sum, one) => sum + one, 0)), [votes, votes, votes, votes]); }
    const one = studentLearningSchema.parse(await api.studentLearning(room.pupils[0]!.id));
    assert.deepEqual([one.displayName, one.done, one.watch], [room.pupils[0]!.displayName, one.chapters.reduce((sum, { done }) => sum + done, 0), room.pupils[0]!.watch]);
    if (grade === 5) assert.ok(!room.pupils.some(({ mark }) => mark && /\d/.test(mark)), 'lớp 5 không có số');
  }
  assert.deepEqual(await api.classLearning(ROOM), await open().classLearning(ROOM), 'tải lại trang không đổi');
});

test('em thật: đúng lần đầu không tính câu đoán, câu có gợi ý tính là chưa đúng; học hôm nay là 0 ngày', async () => {
  const { steps } = load<TheoryLesson>(`lessons/${LESSON}`), [a, b] = steps.filter(({ guess }) => !guess), guess = steps.find((step) => step.guess), tries = (stepId: string, correct: boolean, usedHint = false) => ({ stepId, answer: 0, correct, usedHint });
  start({ learned: { 'hamy.8a': { done: { [LESSON]: null }, steps: {}, days: [dayOf(new Date())], xp: {}, attempts: { [LESSON]: [...(guess ? [tries(guess.id, false)] : []), tries(a!.id, true), tries(b!.id, true, true), tries(b!.id, true)] } } } });
  const one = await open().studentLearning('hamy.8a');
  assert.deepEqual([one.done, one.first, one.hints, one.daysAgo, one.chapter], [1, 50, 1, 0, 1]);
  // Như máy chủ: em bị khóa không tính vào lớp, nhưng mở trang của em vẫn xem được.
  await open().changeStudent('hamy.8a', { locked: true });
  assert.equal((await open().classLearning(ROOM)).pupils.length, 34);
  assert.equal((await open().studentLearning('hamy.8a')).first, 50);
});

test('phiếu dưới 5 không ra số nào; lớp đủ phiếu vẫn hiện và ghi rõ lớp nào chưa gộp', async () => {
  const api = open(), all = pollResultSchema.parse(await api.pollResult('phieu-mau', null)), few = await api.pollResult('phieu-mau', '2026-2027-5A');
  assert.deepEqual([all.votes, all.leftOut, all.others.length], [31, ['5A'], 4]);
  assert.deepEqual(few, { votes: 0, leftOut: ['5A'], questions: null, others: [] });
  await api.deletePollOther('phieu-mau', all.others[1]!.id);
  const after = await api.pollResult('phieu-mau', null);
  assert.deepEqual([after.others.map(({ text }) => text), after.questions![1]!.other], [['Buổi tối học trên mạng', 'Lúc nào có thầy dạy Tin', 'Nghỉ hè'], 4]);
  await api.deletePoll('phieu-mau');
  assert.deepEqual(await open().polls(), [], 'xóa phiếu mẫu rồi thì không tự hiện lại');
});
