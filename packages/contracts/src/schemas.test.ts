import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isNetworkFor, NETWORK_CHOICES } from './network.ts';
import { meSchema, newStudentSchema, ROSTER_LIMITS, reviewSchema, rosterImportSchema, schoolStudentSchema, stepSchema, studentChangeSchema, submissionPayloadSchema } from './index.ts';

const step = { id: 's1', title: 'Đoán xem', widget: { type: 'none' }, options: ['A', 'B'], answer: { choice: 0 }, feedback: { correct: 'Đúng', wrong: 'Sai' } };

test('bước hợp lệ được nhận', () => assert.equal(stepSchema.safeParse(step).success, true));
test('trường gõ sai tên bị từ chối', () => assert.equal(stepSchema.safeParse({ ...step, optoins: [] }).success, false));
test('loại hình lạ bị từ chối', () => assert.equal(stepSchema.safeParse({ ...step, widget: { type: 'video' } }).success, false));
test('trọng số phần thưởng ngoài khoảng bị từ chối', () => {
  const send = (up: number) => submissionPayloadSchema.safeParse({ kind: 'lab2d', mode: 'sliders', weights: { up, spin: 0, force: 0 } }).success;
  assert.deepEqual([send(1), send(5), send(NaN)], [true, false, false]);
});
test('mạng nơ-ron chỉ nhận các mức trong danh sách, đúng môi trường', () => {
  const send = (network: object) => submissionPayloadSchema.safeParse({ kind: 'lab2d', mode: 'code', code: '', network }).success, good = { hidden: 48, learningRate: 0.005, games: 150 };
  assert.deepEqual([send(good), send({ ...good, hidden: 4096 }), send({ ...good, games: 1e6 }), send({ hidden: 48 })], [true, false, false, false]);
  assert.deepEqual([isNetworkFor('pendulum', good), isNetworkFor('cartpole', good), isNetworkFor('pendulum', undefined)], [true, false, false]);
  for (const { hidden, learningRate, games } of Object.values(NETWORK_CHOICES)) for (const one of hidden) assert.equal(send({ hidden: one, learningRate: learningRate[0], games: games[0] }), true);
});
test('tài khoản không nhận trường ngoài hợp đồng, ví dụ email', () => {
  const me = { id: '1', displayName: 'A', username: 'a.8a', role: 'student', school: { code: 'X', name: 'X' }, class: null, settings: { theme: 'dark', textSize: 'normal', motion: 'full', sound: 'on' }, mustChangePassword: false, seen: ['welcome'] };
  assert.equal(meSchema.safeParse(me).success, true);
  assert.equal(meSchema.safeParse({ ...me, email: 'a@b.c' }).success, false);
});
test('câu ôn gửi xuống trình duyệt không được kèm đáp án, lời giải thích hay bài gốc', () => {
  const { answer, feedback, ...question } = step, review = (one: object) => reviewSchema.safeParse({ id: 'r', chapterId: 'c', questions: [one], answered: [] }).success;
  assert.equal(review(question), true);
  for (const extra of [{ answer }, { feedback }, { lessonId: 'x' }]) assert.equal(review({ ...question, ...extra }), false);
});
const row = { line: 2, displayName: 'Nguyễn Hà My', grade: '8', className: '8A' }, roster = (more: object = {}): boolean => rosterImportSchema.safeParse({ schoolYear: '2026-2027', save: false, confirmed: false, rows: [row], ...more }).success;
test('danh sách lớp: ô gõ sai hay bỏ trống vẫn nhận, để máy chủ báo đúng dòng', () => {
  assert.equal(roster(), true);
  for (const wrong of [{ grade: 'tám' }, { grade: '' }, { displayName: '' }, { className: '7A' }]) assert.equal(roster({ rows: [{ ...row, ...wrong }] }), true);
});
test('danh sách lớp: cột thừa như ngày sinh bị từ chối, không lặng lẽ nhận', () => assert.equal(roster({ rows: [{ ...row, birthday: '2013-01-01' }] }), false));
test('danh sách lớp: trống, quá dài, năm học sai thì từ chối', () => {
  const many = (length: number) => Array.from({ length }, (_, i) => ({ ...row, line: i + 2 }));
  assert.deepEqual([roster({ rows: many(ROSTER_LIMITS.rows) }), roster({ rows: many(ROSTER_LIMITS.rows + 1) }), roster({ rows: [] }), roster({ rows: [{ ...row, displayName: 'a'.repeat(ROSTER_LIMITS.cell + 1) }] })], [true, false, false, false]);
  for (const schoolYear of ['2026', '2026-2028', '2027-2026', '2026/2027']) assert.equal(roster({ schoolYear }), false, schoolYear);
});
test('thêm và sửa một học sinh: tên trống hay không đổi gì thì từ chối', () => {
  const change = (value: object): boolean => studentChangeSchema.safeParse(value).success, add = (displayName: string): boolean => newStudentSchema.safeParse({ displayName, classId: 'c' }).success;
  assert.deepEqual([change({ locked: false }), change({ displayName: 'Hà My', classId: 'c' }), change({}), change({ locked: undefined }), change({ displayName: '  ' }), change({ username: 'x' })], [true, true, false, false, false, false]);
  assert.deepEqual([add('Hà My'), add(' ')], [true, false]);
});
test('quản trị xem một học sinh: không được kèm điểm, sao, XP hay mật khẩu', () => {
  const student = { id: '1', displayName: 'Nguyễn Hà My', username: 'hamy.8a', class: { id: 'c', name: '8A' }, onFirstPassword: true, locked: false };
  assert.equal(schoolStudentSchema.safeParse(student).success, true);
  for (const extra of [{ score: 9 }, { stars: 3 }, { xp: 10 }, { password: 'x' }]) assert.equal(schoolStudentSchema.safeParse({ ...student, ...extra }).success, false);
});
