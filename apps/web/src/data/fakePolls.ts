/** Phiếu của trường trong bản dùng thử, nằm trong trình duyệt. Cùng luật với máy chủ, vì dùng chung contracts/poll. */
import type { Poll, PollAnswer, PollAsk, PollDraft, PollResult } from 'contracts';
import { answersFault, optionsOf, OTHER_PRIVATE, POLL_LIMITS, pollFault, tidyPoll } from 'contracts/poll';
import { votesToShow } from 'contracts/report';
import { tidy } from 'contracts/roster';
import { ApiFailure } from './api.ts';

/** done là những em đã được hỏi. votes và others không có tên em nào, như máy chủ. */
export interface FakePoll extends PollAsk { classes: { id: string; open: boolean; answered: number }[]; done: string[]; votes: Record<string, number>; others: { room: string; questionId: string; text: string }[]; /** Hình tải lên, dạng data URL. */ image?: string }

const invalid = (message: string): ApiFailure => new ApiFailure('INVALID', message), LOCKED = 'Đã có học sinh trả lời nên không sửa câu hỏi được nữa. Nhân bản phiếu để sửa.';
const answered = ({ classes }: FakePoll): number => classes.reduce((sum, one) => sum + one.answered, 0);
export const pollOf = ({ id, title, picture, questions, classes, ...rest }: FakePoll): Poll => ({ id, title, picture, questions, classes, answered: answered({ id, title, picture, questions, classes, ...rest }) });
export const pollAt = (polls: readonly FakePoll[], id: string): FakePoll => { const poll = polls.find((one) => one.id === id); if (!poll) throw new ApiFailure('NOT_FOUND', 'Không tìm thấy phiếu này.'); return poll; };
const change = (polls: readonly FakePoll[], id: string, work: (poll: FakePoll) => FakePoll): FakePoll[] => { pollAt(polls, id); return polls.map((one) => (one.id === id ? work(one) : one)); };

const usable = (draft: PollDraft): PollDraft => { const tidied = tidyPoll(draft), fault = pollFault(tidied); if (fault) throw invalid(fault); return tidied; };
export const addPoll = (polls: readonly FakePoll[], id: string, draft: PollDraft): FakePoll[] => [{ id, ...usable(draft), classes: [], done: [], votes: {}, others: [] }, ...polls];
const mustBeEditable = (poll: FakePoll): void => { if (answered(poll)) throw invalid(LOCKED); if (poll.classes.some(({ open }) => open)) throw invalid('Phiếu đang mở. Tắt phiếu ở mọi lớp rồi mới sửa, để em đang trả lời không bị ghi nhầm đáp án.'); };
export const editPoll = (polls: readonly FakePoll[], id: string, draft: PollDraft): FakePoll[] => change(polls, id, (poll) => { mustBeEditable(poll); return { ...poll, ...usable(draft) }; });
export const drawPoll = (polls: readonly FakePoll[], id: string, image: string): FakePoll[] => change(polls, id, (poll) => { mustBeEditable(poll); return { ...poll, picture: 'own', image }; });
export function copyPoll(polls: readonly FakePoll[], id: string, copy: string): FakePoll[] {
  const { title, picture, questions, image } = pollAt(polls, id), end = ' (bản sao)';
  return [{ id: copy, title: title.endsWith(end) ? title : `${title.slice(0, POLL_LIMITS.title - end.length)}${end}`, picture, questions, ...(image && { image }), classes: [], done: [], votes: {}, others: [] }, ...polls];
}
export const switchPoll = (polls: readonly FakePoll[], id: string, room: string, open: boolean): FakePoll[] => change(polls, id, (poll) => ({ ...poll, classes: poll.classes.some((one) => one.id === room) ? poll.classes.map((one) => (one.id === room ? { ...one, open } : one)) : [...poll.classes, { id: room, open, answered: 0 }] }));

/** Phiếu cũ nhất đang mở cho lớp mà em chưa được hỏi. */
export function nextPoll(polls: readonly FakePoll[], room: string, username: string): PollAsk | null {
  const found = polls.filter(({ classes, done }) => classes.some((one) => one.id === room && one.open) && !done.includes(username)).at(-1);
  return found ? { id: found.id, title: found.title, picture: found.picture, questions: found.questions } : null;
}
export const answerPoll = (polls: readonly FakePoll[], id: string, room: string, username: string, sent: PollAnswer[] | null): FakePoll[] => change(polls, id, (poll) => {
  if (!poll.classes.some((one) => one.id === room && one.open)) throw new ApiFailure('FORBIDDEN', 'Phiếu này không còn mở.');
  if (poll.done.includes(username)) return poll;
  const asked = { ...poll, done: [...poll.done, username] };
  if (!sent) return asked;
  const answers = sent.map((one) => ({ ...one, other: one.other === null ? null : tidy(one.other) })), fault = answersFault(poll.questions, answers);
  if (fault) throw invalid(fault === 'private' ? OTHER_PRIVATE : 'Dữ liệu gửi lên không đúng khuôn.');
  const votes = { ...poll.votes };
  for (const { questionId, picks, other } of answers) for (const option of [...picks, ...(other === null ? [] : [-1])]) { const key = `${room}|${questionId}|${option}`; votes[key] = (votes[key] ?? 0) + 1; }
  return { ...asked, votes, others: [...poll.others, ...answers.flatMap(({ questionId, other }) => (other === null ? [] : [{ room, questionId, text: other }]))].sort((a, b) => a.text.localeCompare(b.text, 'vi')), classes: poll.classes.map((one) => (one.id === room ? { ...one, answered: one.answered + 1 } : one)) };
});

/** Cùng luật 5 phiếu với máy chủ. rooms: những lớp muốn xem. */
export function pollResult({ questions, classes, votes, others }: FakePoll, rooms: readonly { id: string; name: string }[]): PollResult {
  const { shown, leftOut } = votesToShow(rooms.map((room) => ({ ...room, votes: classes.find(({ id }) => id === room.id)?.answered ?? 0 }))), count = (question: string, option: number): number => shown.reduce((sum, { id }) => sum + (votes[`${id}|${question}|${option}`] ?? 0), 0);
  return {
    votes: shown.reduce((sum, one) => sum + one.votes, 0), leftOut: leftOut.map(({ name }) => name),
    questions: shown.length ? questions.map((question) => ({ id: question.id, picks: optionsOf(question).map((_, option) => count(question.id, option)), other: count(question.id, -1) })) : null,
    others: others.filter(({ room }) => shown.some(({ id }) => id === room)).map(({ room, questionId, text }) => ({ id: `${room}|${questionId}|${text}`, questionId, text })),
  };
}
export const deleteOther = (polls: readonly FakePoll[], id: string, other: string): FakePoll[] => change(polls, id, (poll) => { const at = poll.others.findIndex(({ room, questionId, text }) => `${room}|${questionId}|${text}` === other); return { ...poll, others: poll.others.filter((_, i) => i !== at) }; });

/** Phiếu có sẵn câu trả lời bịa, để xem màn kết quả mà không cần mười người ngồi trả lời. Lớp 5A chỉ có 4 phiếu, để thấy luật 5 phiếu. */
export const samplePoll = (rooms: { few: string; many: string }): FakePoll => ({
  id: 'phieu-mau', title: 'Phiếu mẫu: Hoạt động ngoài giờ', picture: 'kitten', done: [], classes: [{ id: rooms.many, open: false, answered: 31 }, { id: rooms.few, open: false, answered: 4 }],
  questions: [{ id: 'c1', ask: 'Em có muốn tham gia câu lạc bộ robot không?', kind: 'yes_no', options: [], other: false }, { id: 'c2', ask: 'Em muốn câu lạc bộ họp vào lúc nào?', kind: 'one', options: ['Sau giờ học', 'Sáng thứ Bảy', 'Giờ ra chơi'], other: true }, { id: 'c3', ask: 'Em thích làm gì ở câu lạc bộ?', kind: 'many', options: ['Lắp robot', 'Viết chương trình', 'Thi đấu với bạn', 'Vẽ và trang trí robot'], other: false }],
  votes: Object.fromEntries(([['c1', [25, 6], 0], ['c2', [11, 13, 3], 4], ['c3', [22, 13, 19, 10], 0]] as const).flatMap(([question, picks, other]) => [...picks.entries(), [-1, other] as const].map(([option, votes]) => [`${rooms.many}|${question}|${option}`, votes]))),
  others: ['Buổi tối học trên mạng', 'Chiều Chủ nhật', 'Lúc nào có thầy dạy Tin', 'Nghỉ hè'].map((text) => ({ room: rooms.many, questionId: 'c2', text })),
});
