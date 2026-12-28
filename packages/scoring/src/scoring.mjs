/** Quy tắc điểm. Hàm thuần, dùng chung cho web, API và máy chấm. */
export const REVIEW_WEIGHT = 4, PRACTICE_WEIGHT = 6, REVIEW_QUESTIONS = 8, STARS_PER_LAB = 3;

/** Khối lớp quyết định cấp học. Lớp 1 đến 4 không thuộc phạm vi. */
export function levelOfGrade(grade) {
  if (grade === 5) return 'lop5';
  if (grade >= 6 && grade <= 9) return 'thcs';
  if (grade >= 10 && grade <= 12) return 'thpt';
  throw new RangeError(`Chưa hỗ trợ lớp ${grade}.`);
}

/** Điểm chương, thang 10, một chữ số thập phân. null nếu học sinh chưa nộp bài ôn chương. */
export function chapterScore({ correct, questions, stars, maxStars }) {
  if (correct === null || correct === undefined) return null;
  if (!(questions > 0) || !(maxStars > 0)) throw new RangeError('Chương phải có câu ôn và ít nhất một bài thực hành.');
  return Math.round((REVIEW_WEIGHT * correct / questions + PRACTICE_WEIGHT * stars / maxStars) * 10 + 1e-9) / 10;
}

/** Lớp 5 không thấy số, chỉ thấy nhận xét. THCS và THPT thấy số với dấu phẩy. */
export function scoreLabel(level, score) {
  if (score === null) return 'Chưa có điểm';
  if (level === 'lop5') return score >= 8 ? 'Hoàn thành tốt' : score >= 5 ? 'Hoàn thành' : 'Chưa hoàn thành';
  return score.toFixed(1).replace('.', ',');
}

/** Sao cộng dồn: sao thứ n chỉ có khi mọi mức từ 1 đến n đều đạt. passes là mảng ba giá trị đúng hoặc sai. */
export const starsFrom = (passes) => { const missed = passes.findIndex((p) => !p); return missed === -1 ? passes.length : missed; };

// ───────────── XP. Không phải điểm học tập, không vào điểm chương ─────────────
export const GUESS_XP = 5, CHOICE_XP = 10, DRAG_XP = 15, STAR_XP = 20;

/** XP của một câu khi làm trọn vẹn. */
const fullXp = (step) => step.guess ? GUESS_XP : 'min' in step.answer ? DRAG_XP : CHOICE_XP;

/**
 * XP của từng lượt trả lời, tính như thể câu đó làm lần đầu. attempts là các lượt của một bài, cũ trước mới sau. answer là null khi học sinh bỏ qua câu.
 * Sai hoặc xem gợi ý thì còn một nửa, làm tròn lên. Trả lời đúng, bỏ qua, hoặc đã sang câu khác là hết một lần làm: lần sau tính lại từ đầu.
 */
export function attemptXps(steps, attempts) {
  const byId = new Map(steps.map((step) => [step.id, step]));
  let current = null, missed = false, paid = false;
  return attempts.map(({ stepId, answer, correct, usedHint }) => {
    if (stepId !== current) { current = stepId; missed = false; paid = false; }
    if (answer === null) { current = null; return 0; }
    missed ||= usedHint || !correct;
    // Câu đoán trả lời sai vẫn đi tiếp nên vẫn có XP, nhưng chọn lại ngay thì không được thêm. Câu đã bị bỏ khỏi bài thì không tính.
    const step = byId.get(stepId), pays = step && !paid && (correct || step.guess);
    if (correct) current = null; else if (pays) paid = true;
    return pays ? (missed ? Math.ceil(fullXp(step) / 2) : fullXp(step)) : 0;
  });
}

/** XP cao nhất từng đạt ở mỗi câu của một bài, chỉ gồm những câu đã có XP. */
export function stepXps(steps, attempts) {
  const best = {};
  attemptXps(steps, attempts).forEach((xp, i) => { const { stepId } = attempts[i]; if (xp > (best[stepId] ?? 0)) best[stepId] = xp; });
  return best;
}

/** XP cho phần sao hơn lần tốt nhất trước đó. */
export const starXp = (before, after) => STAR_XP * Math.max(0, after - before);

// ───────────── Qua bài lý thuyết ─────────────
/** Ngưỡng qua bài khi người soạn không đặt riêng: mức trung bình. */
export const PASS_PERCENT = 50;

/**
 * Những câu phải làm lại mới qua bài. Trống là đã qua.
 * Chỉ xét câu bắt buộc, tức là bỏ câu đoán và câu hỏi thêm. Làm lại những câu chưa có gì trước; câu nào cũng trả lời được rồi mà vẫn thiếu thì tới những câu mới được một nửa.
 */
export function stepsToRedo({ steps, passPercent = PASS_PERCENT }, attempts) {
  const best = stepXps(steps, attempts), required = steps.filter((step) => !step.guess && !step.bonus), total = (of) => required.reduce((sum, step) => sum + of(step), 0);
  if (total((step) => best[step.id] ?? 0) * 100 >= passPercent * total(fullXp)) return [];
  const empty = required.filter((step) => !best[step.id]);
  return (empty.length ? empty : required.filter((step) => best[step.id] < fullXp(step))).map((step) => step.id);
}
