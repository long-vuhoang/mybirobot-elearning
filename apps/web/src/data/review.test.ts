import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import type { Course, Level, Review, TheoryLesson } from 'contracts';
import type { Api } from './api.ts';
import { lessonsOf, scoreParts } from './course.ts';
import { createFakeApi, DEMO_ENTRY, DEMO_SCHOOL } from './fake.ts';

const load = <T,>(path: string): T => JSON.parse(readFileSync(new URL(`../../../../content/${path}.json`, import.meta.url), 'utf8')) as T;
const store = new Map<string, string>();
globalThis.localStorage = { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => { store.set(key, value); }, removeItem: (key: string) => { store.delete(key); } } as Storage;

let api: Api;
/** Đứng ở bài ôn của chương, mọi bài phía trước đã xong, bài thực hành được hai sao. */
async function stand(username: string, level: Level, lessonId: string): Promise<void> {
  const lessons = lessonsOf(load<Course>(`course.${level}`));
  store.set('mybirobot.ban-duyet', JSON.stringify({ user: null, settings: {}, learned: { [username]: { done: Object.fromEntries(lessons.slice(0, lessons.findIndex(({ id }) => id === lessonId)).map(({ id, kind }) => [id, kind.startsWith('lab') ? 2 : null])), steps: {}, days: [], attempts: {}, xp: {} } } }));
  api = createFakeApi({ version: 'v', course: async (of) => load<Course>(`course.${of}`), lesson: async (id) => load<TheoryLesson>(`lessons/${id}`), verify: () => Promise.reject(new Error('không dùng')) });
  await api.login({ schoolCode: DEMO_SCHOOL, username, password: DEMO_ENTRY });
}
beforeEach(() => stand('hamy.8a', 'thcs', 'thcs.c2.b6'));

const rightAnswer = (questionId: string): number => { const [lessonId, stepId] = questionId.split('/') as [string, string], { answer } = load<TheoryLesson>(`lessons/${lessonId}`).steps.find(({ id }) => id === stepId)!; return 'min' in answer ? answer.min : answer.choice; };
const take = async (review: Review, correct: number): Promise<void> => { for (const [i, { id }] of review.questions.entries()) assert.equal((await api.answerReview(review.id, id, i < correct ? rightAnswer(id) : -999)).correct, i < correct); };

test('dữ liệu giả ôn chương như máy chủ: 8 câu, đang dở thì trả đúng lần đó, nộp xong có điểm và mở chương sau', async () => {
  const review = await api.startReview('thcs.c2');
  assert.equal(review.questions.length, 8);
  assert.deepEqual([...new Set(review.questions.flatMap((question) => Object.keys(question)))].sort().filter((key) => !['id', 'title', 'widget', 'options'].includes(key)), [], 'không kèm đáp án');
  await assert.rejects(api.finishReview(review.id), { code: 'INVALID' });
  await api.answerReview(review.id, review.questions[0]!.id, rightAnswer(review.questions[0]!.id));
  const back = await api.startReview('thcs.c2');
  assert.deepEqual([back.id, back.questions, back.answered.length], [review.id, review.questions, 1]);
  assert.deepEqual((await api.progress()).next, { lessonId: 'thcs.c2.b6', stepIndex: 1, steps: 8, skipped: [] });
  assert.equal((await api.answerReview(review.id, review.questions[0]!.id, -999)).correct, true, 'chỉ nhận câu trả lời đầu tiên');
  await take(review, 6);
  const { correct, weakLessons, progress } = await api.finishReview(review.id), chapter = progress.chapters['thcs.c2']!;
  assert.deepEqual([correct, chapter.correct, chapter.label, progress.lessons['thcs.c2.b6']!.status, progress.next?.lessonId], [6, 6, '7,0', 'done', 'thcs.c3.b1']);
  assert.ok(weakLessons.length > 0);
  // Ôn lần nữa kém hơn: câu mới, giữ lần tốt nhất.
  const again = await api.startReview('thcs.c2');
  assert.deepEqual(again.questions.filter(({ id }) => review.questions.some((one) => one.id === id)), []);
  await take(again, 2);
  const worse = await api.finishReview(again.id);
  assert.deepEqual([worse.correct, worse.progress.chapters['thcs.c2']!.correct], [2, 6]);
});
test('dữ liệu giả cho lớp 5: chỉ có lời nhận xét, không có con số nào', async () => {
  await stand('minhan.5a', 'lop5', 'lop5.c1.b5');
  const review = await api.startReview('lop5.c1');
  await take(review, 8);
  const { correct, progress } = await api.finishReview(review.id), chapter = progress.chapters['lop5.c1']!;
  assert.deepEqual([correct, chapter.correct, chapter.score, chapter.label], [null, null, null, 'Hoàn thành tốt']);
  assert.equal(scoreParts(chapter), null);
});
test('bài vừa bỏ một câu của lần ôn dở: mở lần mới, không kẹt', async () => {
  const review = await api.startReview('thcs.c2');
  store.set('mybirobot.ban-duyet', store.get('mybirobot.ban-duyet')!.replace(review.questions[0]!.id, 'thcs.c2.b1/cau-da-bo'));
  const fresh = await api.startReview('thcs.c2');
  assert.notEqual(fresh.id, review.id);
  assert.equal(fresh.questions.length, 8);
});
test('chương nào cũng mượn đủ 8 câu', async () => {
  for (const [username, level] of [['minhan.5a', 'lop5'], ['hamy.8a', 'thcs'], ['quanghuy.11b', 'thpt']] as const) {
    await stand(username, level, lessonsOf(load<Course>(`course.${level}`))[0]!.id);
    for (const { id } of load<Course>(`course.${level}`).chapters) assert.equal(new Set((await api.startReview(id)).questions.map((question) => question.id)).size, 8, id);
  }
});
test('hai phần điểm cộng lại luôn đúng bằng điểm chương', () => {
  const number = (text: string): number => Number(text.replace(',', '.'));
  for (let correct = 0; correct <= 8; correct++) for (const maxStars of [3, 6, 9, 12]) for (let stars = 0; stars <= maxStars; stars++) {
    const score = Math.round((4 * correct / 8 + 6 * stars / maxStars) * 10 + 1e-9) / 10, parts = scoreParts({ correct, questions: 8, stars, maxStars, score, label: '' })!;
    assert.equal(Math.round((number(parts.review.points) + number(parts.practice.points)) * 10), Math.round(score * 10), `${correct} câu, ${stars}/${maxStars} sao`);
  }
  assert.equal(scoreParts({ correct: null, questions: 8, stars: 2, maxStars: 3, score: null, label: 'Chưa có điểm' }), null);
});
