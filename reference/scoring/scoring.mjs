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
