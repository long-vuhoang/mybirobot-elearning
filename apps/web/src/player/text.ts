import { COMMON, type Voice } from '../lang/index.ts';

export const TEXT = {
  ...COMMON,
  dontKnow: (v: Voice) => `${v.Me} chưa biết`,
  showHint: 'Xem gợi ý',
  check: 'Kiểm tra',
  next: 'Tiếp tục',
  finish: 'Hoàn thành bài',
  retry: 'Thử lại',
  feedback: { correct: 'Đúng rồi', guessWrong: 'Chưa phải, nhưng đoán là để học', wrong: 'Gần đúng rồi, thử lại nhé', hint: 'Gợi ý' },
  openPad: 'Mở giấy nháp',
  closePad: 'Xóa và cất giấy nháp',
  pad: 'Giấy nháp',
  bonusNote: 'Câu hỏi thêm, bỏ qua cũng được.',
  reviewProgress: 'Ôn chương',
  reviewNote: (chapter: number, no: number, count: number) => `Ôn chương ${chapter}, câu ${no} trên ${count}. Mỗi câu chỉ trả lời một lần.`,
  reviewWrong: 'Chưa đúng',
  nextQuestion: 'Câu tiếp theo',
  seeScore: 'Xem điểm',
  seeResult: 'Xem kết quả',
  guessNote: 'Cứ đoán thử, câu này không tính điểm.',
} as const;
