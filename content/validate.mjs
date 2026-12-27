/** Kiểm tra nội dung trước khi đưa lên web. Chạy: node validate.mjs [thư mục]. Thoát mã 1 nếu có lỗi. */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.argv[2] ?? dirname(fileURLToPath(import.meta.url));
const errors = [], waiting = [];
const read = (file) => JSON.parse(readFileSync(join(root, file), 'utf8'));
const WIDGETS = ['none', 'image', 'armCompare', 'armSlider', 'armAngle', 'formula', 'robotJoint'];
const RULES = {
  lab2d: ['winsAtLeast', 'meanTorqueAtMost'],
  lab3d: ['sdkChecks', 'goalWithin', 'maxBlocks', 'passesWithGoals', 'passesWithFaults'],
  verify: ['weakestFound', 'allThresholdsFound', 'teacherAccepted'],
};
const MIN_BANK = 16;

function checkStep(step, where, fail) {
  if (!step.title) fail(`${where}: thiếu title.`);
  if (step.title?.length > 140) fail(`${where}: title dài ${step.title.length} ký tự, tối đa 140.`);
  if (!WIDGETS.includes(step.widget?.type)) fail(`${where}: không có widget "${step.widget?.type}".`);
  if (!step.feedback?.correct || !step.feedback?.wrong) fail(`${where}: cần feedback.correct và feedback.wrong.`);
  if ('choice' in (step.answer ?? {})) {
    if (!(step.options?.length >= 2)) fail(`${where}: câu chọn cần ít nhất 2 lựa chọn.`);
    if (!step.options?.[step.answer.choice]) fail(`${where}: answer.choice nằm ngoài danh sách lựa chọn.`);
  } else if (step.widget?.type === 'armSlider') {
    const { min, max } = step.answer ?? {}, w = step.widget;
    if (!(min <= max && min >= w.minCm && max <= w.maxCm)) fail(`${where}: khoảng đáp án không nằm trong thanh kéo.`);
    if (w.fromCm >= min && w.fromCm <= max) fail(`${where}: vị trí ban đầu đã là đáp án.`);
  } else fail(`${where}: thiếu answer.`);
}

function checkLesson(ref) {
  const file = ref.kind === 'theory' ? `lessons/${ref.id}.json` : ref.kind === 'review' ? `banks/${ref.id}.json` : `labs/${ref.id}.json`;
  if (!existsSync(join(root, file))) { if (ref.status === 'ready') errors.push(`${ref.id}: ghi là ready nhưng thiếu ${file}.`); else waiting.push(ref.id); return; }
  const lesson = read(file), fail = (message) => errors.push(`${ref.id}: ${message}`);
  if (lesson.id !== ref.id || lesson.kind !== ref.kind) fail('id hoặc kind không khớp course.json.');
  if (ref.kind === 'theory') {
    if (lesson.steps.length < 4 || lesson.steps.length > 5) fail(`có ${lesson.steps.length} bước, cần 4 hoặc 5.`);
    if (!lesson.steps[0]?.guess) fail('bước đầu phải là câu đoán (guess: true).');
    if (lesson.steps.slice(1).some((s) => s.guess)) fail('chỉ bước đầu được là câu đoán.');
    if (!lesson.sources?.length) fail('bài lý thuyết phải ghi nguồn.');
    lesson.steps.forEach((s, i) => checkStep(s, `bước ${i + 1}`, fail));
  } else if (ref.kind === 'review') {
    if (lesson.bank.length < MIN_BANK) fail(`ngân hàng có ${lesson.bank.length} câu, cần ít nhất ${MIN_BANK}.`);
    lesson.bank.forEach((s, i) => checkStep(s, `câu ${i + 1}`, fail));
  } else {
    if (lesson.stars?.length !== 3) fail('stars phải có đúng ba nhóm.');
    if (!lesson.stars?.[0]?.length) fail('sao 1 phải có ít nhất một điều kiện.');
    for (const r of lesson.stars?.flat() ?? []) if (!RULES[ref.kind].includes(r.rule)) fail(`không có điều kiện "${r.rule}" cho ${ref.kind}.`);
    if (ref.kind === 'lab3d' && lesson.sdkLesson !== ref.sdkLesson) fail('sdkLesson không khớp course.json.');
  }
}

const ids = new Set();
for (const level of ['lop5', 'thcs', 'thpt']) {
  const course = read(`course.${level}.json`);
  for (const chapter of course.chapters) {
    const kinds = chapter.lessons.map((l) => l.kind);
    if (kinds.at(-1) !== 'review' || kinds.filter((k) => k === 'review').length !== 1) errors.push(`${chapter.id}: phải kết thúc bằng đúng một bài ôn chương.`);
    if (!kinds.some((k) => ['lab2d', 'lab3d', 'verify'].includes(k))) errors.push(`${chapter.id}: cần ít nhất một bài thực hành, nếu không sẽ không tính được điểm chương.`);
    for (const ref of chapter.lessons) { if (ids.has(ref.id)) errors.push(`${ref.id}: trùng mã bài.`); ids.add(ref.id); checkLesson(ref); }
  }
}
for (const dir of ['lessons', 'labs', 'banks']) if (existsSync(join(root, dir))) for (const f of readdirSync(join(root, dir))) if (!ids.has(f.replace('.json', ''))) errors.push(`${dir}/${f}: không có trong course nào.`);

console.log(`${ids.size} bài trong lộ trình, ${ids.size - waiting.length} bài đã có nội dung, ${waiting.length} bài đang chờ.`);
if (errors.length) { console.error(`${errors.length} lỗi:\n- ${errors.join('\n- ')}`); process.exit(1); }
console.log('Không có lỗi.');
