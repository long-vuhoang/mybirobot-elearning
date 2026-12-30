/** Luật của phiếu khảo sát do trường tự soạn, docs/16. Máy chủ, màn soạn và bản dùng thử dùng chung, để ba nơi không nói khác nhau. Hàm thuần. */
import { tidy } from './roster.ts';
import type { PollAnswer, PollDraft, PollQuestion } from './types.ts';

export const POLL_LIMITS = { questions: 10, fewestOptions: 2, options: 8, title: 80, ask: 200, option: 80, other: 100, pictureBytes: 2 * 1024 * 1024 } as const;

/** Có / Không thì đáp án có sẵn, trường không phải gõ. */
export const optionsOf = ({ kind, options }: PollQuestion): string[] => (kind === 'yes_no' ? ['Có', 'Không'] : options);

/** Bỏ khoảng trắng thừa và ký tự ẩn, bỏ ô đáp án trống, đánh lại mã câu theo thứ tự. */
export const tidyPoll = ({ title, picture, questions }: PollDraft): PollDraft => ({
  title: tidy(title), picture,
  questions: questions.map(({ ask, kind, options, other }, i) => ({ id: `c${i + 1}`, ask: tidy(ask), kind, options: kind === 'yes_no' ? [] : options.map(tidy).filter(Boolean), other: kind !== 'yes_no' && other })),
});

/** Vì sao phiếu chưa dùng được, null là được. Nhận phiếu đã qua tidyPoll. */
export function pollFault({ title, questions }: PollDraft): string | null {
  if (!title) return 'Phiếu chưa có tên.';
  if (title.length > POLL_LIMITS.title) return `Tên phiếu dài quá ${POLL_LIMITS.title} chữ.`;
  if (!questions.length) return 'Phiếu chưa có câu hỏi nào.';
  if (questions.length > POLL_LIMITS.questions) return `Mỗi phiếu tối đa ${POLL_LIMITS.questions} câu.`;
  for (const [i, { ask, kind, options }] of questions.entries()) {
    const where = `Câu ${i + 1}`;
    if (!ask) return `${where} chưa có nội dung.`;
    if (ask.length > POLL_LIMITS.ask) return `${where} dài quá ${POLL_LIMITS.ask} chữ.`;
    if (kind === 'yes_no') continue;
    if (options.length < POLL_LIMITS.fewestOptions) return `${where} cần ít nhất ${POLL_LIMITS.fewestOptions} đáp án.`;
    if (options.length > POLL_LIMITS.options) return `${where} có quá ${POLL_LIMITS.options} đáp án.`;
    if (options.some((option) => option.length > POLL_LIMITS.option)) return `${where} có đáp án dài quá ${POLL_LIMITS.option} chữ.`;
    if (new Set(options.map((option) => option.toLocaleLowerCase('vi'))).size < options.length) return `${where} có hai đáp án giống nhau.`;
  }
  return null;
}

/** Số điện thoại, email, đường dẫn. Trẻ hay ghi vào ô viết tự do, mà phiếu đã hứa là ẩn danh. */
const PRIVATE = [/(?:\d[\s.()-]*){9,}/, /\S+@\S+/, /https?:|www\.|\b[\w-]+\.(?:com|net|org|vn|info|me|io)\b/i];
export const OTHER_PRIVATE = 'Đừng ghi số điện thoại, email hay địa chỉ web nhé. Xóa đi rồi gửi lại.';
export const isPrivate = (text: string): boolean => PRIVATE.some((one) => one.test(text.normalize('NFKC')));

/** Các câu trả lời có đúng với phiếu không. 'private' là có chữ không nên gửi, còn lại sai khuôn là 'shape'. Nhận chữ đã qua tidy. */
export function answersFault(questions: readonly PollQuestion[], answers: readonly PollAnswer[]): 'shape' | 'private' | null {
  if (answers.length !== questions.length) return 'shape';
  for (const [i, question] of questions.entries()) {
    const { questionId, picks, other } = answers[i]!, many = question.kind === 'many', chosen = picks.length + Number(other !== null);
    if (questionId !== question.id || new Set(picks).size < picks.length || picks.some((pick) => !Number.isInteger(pick) || pick < 0 || pick >= optionsOf(question).length)) return 'shape';
    if (chosen < 1 || (!many && chosen > 1) || (other !== null && (!question.other || !other || other.length > POLL_LIMITS.other))) return 'shape';
    if (other !== null && isPrivate(other)) return 'private';
  }
  return null;
}
