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
 * XP cao nhất từng đạt ở mỗi câu của một bài, chỉ gồm những câu đã có XP.
 * attempts là mọi lượt trả lời của bài đó, cũ trước mới sau, kể cả những lần học lại.
 * Sai hoặc xem gợi ý thì còn một nửa, làm tròn lên. Trả lời đúng, hoặc đã sang câu khác, là hết một lần làm: lần sau tính lại từ đầu.
 */
export function stepXps(steps, attempts) {
  const best = {}, byId = new Map(steps.map((step) => [step.id, step]));
  let current = null, missed = false;
  for (const { stepId, correct, usedHint } of attempts) {
    if (stepId !== current) { current = stepId; missed = false; }
    missed ||= usedHint || !correct;
    const step = byId.get(stepId);
    // Câu đoán trả lời sai vẫn đi tiếp nên vẫn có XP. Câu đã bị bỏ khỏi bài thì không tính.
    if (step && (correct || step.guess)) best[stepId] = Math.max(best[stepId] ?? 0, missed ? Math.ceil(fullXp(step) / 2) : fullXp(step));
    if (correct) current = null;
  }
  return best;
}

/** XP cho phần sao hơn lần tốt nhất trước đó. */
export const starXp = (before, after) => STAR_XP * Math.max(0, after - before);
