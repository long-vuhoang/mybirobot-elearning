/** Mời em trả lời phiếu ý kiến, ở Trang chủ hoặc Lộ trình, khi thầy cô đang mở phiếu cho lớp. Mỗi lần vào màn chỉ hỏi một phiếu. */
import type { Me, Opinion } from 'contracts';
import { useEffect, useState } from 'react';
import { isPutOff, putOff, sendOpinion, useCourse, usePlaygroundLock, useVoice } from '../data/index.ts';
import { movingUrl } from '../pictures/index.ts';
import { AskBox, type AskQuestion } from './AskBox.tsx';
import { ASK_WAIT_MS, lessMotion } from './moment.ts';
import { TEXT } from './text.ts';

const KEYS = ['fit', 'liking', 'more', 'helps'] as const;

export function Ask({ me }: { me: Me }) {
  const { level } = me.class!, { data } = useCourse(level), lock = usePlaygroundLock(level), voice = useVoice(), T = TEXT.survey;
  /** Phiếu đang hiện, hoặc vừa trả lời xong. Đặt rồi thì không đổi nữa cho tới khi rời màn này. */
  const [shown, setShown] = useState<string | null>(null), [closed, setClosed] = useState(false);
  // Học hết lộ trình thì được mời vào Playground trước, xem Invite.tsx.
  const inviting = !!lock?.open && !me.seen.includes('playground'), survey = data?.progress.survey ?? null, wanted = !inviting && survey && !isPutOff(survey) ? survey : null;
  useEffect(() => {
    if (!wanted || shown) return;
    const timer = setTimeout(() => setShown(wanted), lessMotion() ? 0 : ASK_WAIT_MS[location.pathname === '/lo-trinh' ? 'path' : 'home']);
    return () => clearTimeout(timer);
  }, [wanted, shown]);
  if (!shown || closed) return null;
  const questions = KEYS.map((key): AskQuestion => ({ id: key, ask: T.asks[key].ask(voice), options: Object.values(T.asks[key].options).map((label) => (typeof label === 'function' ? label(voice) : label)) }));
  return (
    <AskBox picture={movingUrl('kitten', lessMotion())} title={T.title(voice)} sound={me.settings.sound !== 'off'} kid={level === 'lop5'} questions={questions}
      intro={<ul className="ask-facts">{T.facts.map((fact, i) => <li key={i}><Sign path={SIGNS[i]!} /><span>{fact(voice)}</span></li>)}</ul>}
      onSend={(answers) => { setClosed(true); sendOpinion(shown, Object.fromEntries(KEYS.map((key, i) => [key, Object.keys(T.asks[key].options)[answers[i]!.picks[0]!]])) as unknown as Opinion); }}
      onLater={() => { putOff(shown); setClosed(true); }}
      onNever={() => { setClosed(true); sendOpinion(shown, null); }} />
  );
}

/** Bình thí nghiệm, mắt bị che, dấu cấm: đúng thứ tự ba dòng mở đầu. */
const SIGNS = [
  'M9 3h6M10 3v6l-6 11h16L14 9V3M7 15h10',
  'M4 4l16 16M10 5.2A11 11 0 0 1 12 5c6 0 10 7 10 7a18 18 0 0 1-3.3 4M6.5 6.8A17 17 0 0 0 2 12s4 7 10 7a10 10 0 0 0 4.500-1.100M9.900 9.900a3 3 0 0 0 4.200 4.200',
  'M5 5l14 14M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z',
];
const Sign = ({ path }: { path: string }) => <svg viewBox="0 0 24 24" width={22} height={22} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>;
