/** Kiểm tra nội dung trước khi đưa lên web. Chạy: node validate.mjs [thư mục]. Thoát mã 1 nếu có lỗi. */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isNetworkFor } from '../packages/contracts/src/network.ts';
import { sliderOf, WIDGET_TYPES } from '../packages/contracts/src/slider.ts';

const root = process.argv[2] ?? dirname(fileURLToPath(import.meta.url));
const errors = [], waiting = [];
const read = (file) => JSON.parse(readFileSync(join(root, file), 'utf8'));
const RULES = {
  lab2d: ['winsAtLeast', 'meanTorqueAtMost', 'meanStepsAtLeast'],
  lab3d: ['sdkChecks', 'goalWithin', 'maxBlocks', 'passesWithGoals', 'passesWithFaults'],
  verify: ['weakestFound', 'allThresholdsFound', 'teacherAccepted'],
};
/** Con lắc chấm bằng số lần đứng vững và mô-men, xe đẩy chấm bằng số bước. */
const ENV_RULES = { pendulum: ['winsAtLeast', 'meanTorqueAtMost'], cartpole: ['meanStepsAtLeast'] };
const MIN_BANK = 16, MAX_BONUS = 2;
const MAX_HINT = 200;

/** Khung mô tả ở Trang chủ: hai câu ngắn, và hình động nếu có. */
const MAX_BRIEF = 120, MAX_DEMO_KB = 1500, usedDemos = new Set();
function checkBrief(ref, level, fail) {
  for (const key of ['purpose', 'outcome']) {
    if (!ref[key]) fail(`thiếu ${key} trong course.${level}.json.`);
    else if (ref[key].length > MAX_BRIEF) fail(`${key} dài ${ref[key].length} ký tự, tối đa ${MAX_BRIEF}.`);
    checkVoice(level, { title: ref[key] ?? '' }, key, fail);
  }
  if (!ref.demo) return;
  usedDemos.add(ref.demo);
  const file = join(root, 'demos', ref.demo);
  if (!['gif', 'webp', 'mp4', 'webm'].some((type) => ref.demo === `${ref.id}.${type}`)) fail(`demo phải tên là ${ref.id}.gif, .webp, .mp4 hoặc .webm.`);
  if (!existsSync(file)) fail(`thiếu tệp demos/${ref.demo}.`);
  else if (statSync(file).size > MAX_DEMO_KB * 1024) fail(`demos/${ref.demo} nặng ${Math.round(statSync(file).size / 1024)} KB, tối đa ${MAX_DEMO_KB} KB. Rút ngắn, thu nhỏ, hoặc đổi sang .webm.`);
}

/** Xưng hô: tiểu học và THCS gọi học sinh là em, THPT gọi là bạn. Không ghi gạch chéo kiểu "em/bạn". */
function checkVoice(level, step, where, fail) {
  const texts = [step.title, ...(step.options ?? []), ...Object.values(step.feedback ?? {})].filter(Boolean).join(' ').toLowerCase();
  if (/(em|bạn|mình)\s*\/\s*(em|bạn|mình)/.test(texts)) fail(`${where}: không ghi xưng hô có gạch chéo.`);
  if (level === 'thpt' && /(^|[^\p{L}])em([^\p{L}]|$)/u.test(texts)) fail(`${where}: THPT gọi học sinh là bạn, không gọi em.`);
  if (level === 'lop5' && /n·m|[^ ]²| rad/.test(texts)) fail(`${where}: lớp 5 không dùng công thức hay đơn vị mô-men.`);
}

function checkStep(step, where, fail) {
  if (!step.title) fail(`${where}: thiếu title.`);
  if (step.title?.length > 140) fail(`${where}: title dài ${step.title.length} ký tự, tối đa 140.`);
  if (!WIDGET_TYPES.includes(step.widget?.type)) fail(`${where}: không có widget "${step.widget?.type}".`);
  if (!step.feedback?.correct || !step.feedback?.wrong) fail(`${where}: cần feedback.correct và feedback.wrong.`);
  if ('choice' in (step.answer ?? {})) {
    if (!(step.options?.length >= 2)) fail(`${where}: câu chọn cần ít nhất 2 lựa chọn.`);
    if (!step.options?.[step.answer.choice]) fail(`${where}: answer.choice nằm ngoài danh sách lựa chọn.`);
  } else if (step.answer && step.widget && sliderOf(step.widget)) {
    const { min, max } = step.answer, slider = sliderOf(step.widget), at = (v) => Math.abs((v - slider.min) / slider.step - Math.round((v - slider.min) / slider.step)) < 1e-6;
    if (!(min <= max && min >= slider.min && max <= slider.max)) fail(`${where}: khoảng đáp án không nằm trong thanh kéo.`);
    if (!at(min) || !at(max) || !at(slider.from)) fail(`${where}: đáp án hoặc vị trí ban đầu không trùng nấc của thanh kéo.`);
    if (slider.from >= min && slider.from <= max) fail(`${where}: vị trí ban đầu đã là đáp án.`);
  } else fail(`${where}: thiếu answer.`);
}

function checkLesson(ref, siblings) {
  const file = ref.kind === 'theory' ? `lessons/${ref.id}.json` : ref.kind === 'review' ? `banks/${ref.id}.json` : `labs/${ref.id}.json`;
  if (!existsSync(join(root, file))) { if (ref.status === 'ready') errors.push(`${ref.id}: ghi là ready nhưng thiếu ${file}.`); else waiting.push(ref.id); return; }
  const lesson = read(file), fail = (message) => errors.push(`${ref.id}: ${message}`);
  if (lesson.id !== ref.id || lesson.kind !== ref.kind) fail('id hoặc kind không khớp course.json.');
  if (ref.kind === 'theory') {
    const extra = lesson.steps.filter((s) => s.bonus).length, core = lesson.steps.length - extra;
    if (core < 4 || core > 5) fail(`có ${core} bước, cần 4 hoặc 5${extra ? ', không kể câu hỏi thêm' : ''}.`);
    if (extra > MAX_BONUS) fail(`có ${extra} câu hỏi thêm, tối đa ${MAX_BONUS}.`);
    if (lesson.steps.some((s) => s.guess && s.bonus)) fail('câu đoán không được là câu hỏi thêm.');
    const { passPercent } = lesson;
    if (passPercent !== undefined && !(Number.isInteger(passPercent) && passPercent >= 1 && passPercent <= 100)) fail('passPercent phải là số nguyên từ 1 đến 100.');
    if (!lesson.steps[0]?.guess) fail('bước đầu phải là câu đoán (guess: true).');
    if (lesson.steps.slice(1).some((s) => s.guess)) fail('chỉ bước đầu được là câu đoán.');
    if (!lesson.sources?.length) fail('bài lý thuyết phải ghi nguồn.');
    lesson.steps.forEach((s, i) => { checkStep(s, `bước ${i + 1}`, fail); checkVoice(ref.id.split('.')[0], s, `bước ${i + 1}`, fail); });
  } else if (ref.kind === 'review') {
    if (lesson.bank.some((s) => s.bonus)) fail('ngân hàng ôn chương không có câu hỏi thêm.');
    if (lesson.bank.length < MIN_BANK) fail(`ngân hàng có ${lesson.bank.length} câu, cần ít nhất ${MIN_BANK}.`);
    lesson.bank.forEach((s, i) => { checkStep(s, `câu ${i + 1}`, fail); checkVoice(ref.id.split('.')[0], s, `câu ${i + 1}`, fail); });
    if (new Set(lesson.bank.map((s) => s.id)).size !== lesson.bank.length || new Set(lesson.bank.map((s) => s.title)).size !== lesson.bank.length) fail('có câu trùng mã hoặc trùng đề.');
    for (const s of lesson.bank) if (!siblings.includes(s.lessonId)) fail(`câu ${s.id}: lessonId "${s.lessonId}" không thuộc chương này.`);
  } else {
    if (lesson.stars?.length !== 3) fail('stars phải có đúng ba nhóm.');
    if (!lesson.stars?.[0]?.length) fail('sao 1 phải có ít nhất một điều kiện.');
    for (const r of lesson.stars?.flat() ?? []) if (!RULES[ref.kind].includes(r.rule)) fail(`không có điều kiện "${r.rule}" cho ${ref.kind}.`);
    // Gợi ý là câu chỉ đường, dài quá thì học sinh không đọc.
    const { hints } = lesson;
    if (hints?.length !== 2 || hints.some((hint) => !hint?.trim() || hint.length > MAX_HINT) || hints[0] === hints[1]) fail(`hints phải có đúng hai câu khác nhau, mỗi câu tối đa ${MAX_HINT} ký tự.`);
    else for (const hint of hints) if (ref.id.startsWith('thpt') ? /(^|[^\p{L}])em([^\p{L}]|$)/iu.test(hint) : /(^|[^\p{L}])bạn([^\p{L}]|$)/iu.test(hint)) fail('hints xưng hô sai cấp học.');
    if (ref.kind === 'lab2d') {
      for (const r of lesson.stars?.flat() ?? []) if (RULES.lab2d.includes(r.rule) && !ENV_RULES[lesson.env]?.includes(r.rule)) fail(`điều kiện "${r.rule}" không dùng cho ${lesson.env}.`);
      if (lesson.start.network && !isNetworkFor(lesson.env, lesson.start.network)) fail(`start.network có số nằm ngoài các mức của ${lesson.env}, xem packages/contracts/src/network.ts.`);
    }
    if (ref.kind === 'verify') {
      const { options = [], choice, correct, wrong } = lesson.weakest ?? {};
      if (options.length < 2 || !(Number.isInteger(choice) && choice >= 0 && choice < options.length)) fail('weakest cần ít nhất hai lựa chọn, và choice phải trỏ vào một trong số đó.');
      if (!correct || !wrong) fail('weakest thiếu correct hoặc wrong.');
    }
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
    for (const ref of chapter.lessons) { if (ids.has(ref.id)) errors.push(`${ref.id}: trùng mã bài.`); ids.add(ref.id); checkBrief(ref, level, (message) => errors.push(`${ref.id}: ${message}`)); checkLesson(ref, chapter.lessons.map((l) => l.id)); }
  }
}
for (const dir of ['lessons', 'labs', 'banks']) if (existsSync(join(root, dir))) for (const f of readdirSync(join(root, dir))) if (!ids.has(f.replace('.json', ''))) errors.push(`${dir}/${f}: không có trong course nào.`);
if (existsSync(join(root, 'demos'))) for (const f of readdirSync(join(root, 'demos'))) if (!usedDemos.has(f)) errors.push(`demos/${f}: không bài nào dùng. Thêm "demo": "${f}" vào bài, hoặc xóa tệp.`);

console.log(`${ids.size} bài trong lộ trình, ${ids.size - waiting.length} bài đã có nội dung, ${waiting.length} bài đang chờ.`);
if (errors.length) { console.error(`${errors.length} lỗi:\n- ${errors.join('\n- ')}`); process.exit(1); }
console.log('Không có lỗi.');
