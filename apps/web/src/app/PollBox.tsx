/** Phiếu của trường trong hộp hỏi ý kiến. Dùng cho học sinh, và để quản trị xem thử lúc soạn. */
import type { PollAnswer, PollAsk } from 'contracts';
import { optionsOf } from 'contracts/poll';
import { movingUrl, pictureUrl } from '../pictures/index.ts';
import { AskBox } from './AskBox.tsx';
import { lessMotion } from './moment.ts';
import { TEXT } from './text.ts';

/** image là địa chỉ của hình trường tải lên. */
export function PollBox({ poll: { title, picture, questions }, image, sound, kid, onSend, onLater, onNever }: { poll: PollAsk; image: string; sound: boolean; kid: boolean; onSend(answers: PollAnswer[]): void; onLater(): void; onNever(): void }) {
  const T = TEXT.poll, pictures = { kitten: movingUrl('kitten', lessMotion()), robot: pictureUrl('robot'), own: image, none: null };
  return (
    <AskBox picture={pictures[picture]} title={picture === 'kitten' ? T.begging : T.asking} sound={sound} kid={kid} onLater={onLater} onNever={onNever}
      intro={<p>{T.about} <b>{title}</b>{T.count(questions.length)}</p>}
      questions={questions.map((question) => ({ id: question.id, ask: question.ask, options: optionsOf(question), many: question.kind === 'many', other: question.other }))}
      onSend={(answers) => onSend(questions.map(({ id }, i) => ({ questionId: id, ...answers[i]! })))} />
  );
}
