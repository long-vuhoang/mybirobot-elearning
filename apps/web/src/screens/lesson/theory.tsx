import type { StepAttempt, TheoryLesson } from 'contracts';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Button } from 'ui';
import { useLocation } from 'wouter';
import { chime, popSound, snapSound, tapSound } from '../../celebrate/index.ts';
import { saveStep, sendAttempt, useCompleteLesson, useLesson, useMe, useVoice } from '../../data/index.ts';
import { Player } from '../../player/index.ts';
import { CornerTools, leaveTo, LoadFailed, UpLink } from '../../shell/index.ts';
import { ExitButton } from './ExitButton.tsx';
import type { FinishState } from './Finish.tsx';
import { FinishFrame } from './FinishFrame.tsx';
import type { LessonPlayerProps } from './players.tsx';
import { TEXT } from './text.ts';
import { XpCounter } from './XpCounter.tsx';

export function Theory({ id, ...rest }: LessonPlayerProps) {
  const { data: lesson, isError, refetch } = useLesson(id);
  if (isError) return <LoadFailed retry={() => void refetch()} />;
  return lesson ? <TheoryPlayer lesson={lesson} {...rest} /> : null;
}

function TheoryPlayer({ lesson, picture, kid, again, startAt, skipped }: { lesson: TheoryLesson } & Omit<LessonPlayerProps, 'id' | 'chapter' | 'opened'>) {
  const [, navigate] = useLocation(), complete = useCompleteLesson(), voice = useVoice(), sound = useMe().data?.settings.sound !== 'off', { id } = lesson;
  // Tiến độ đổi trong lúc học, nên chỉ lấy bước mở đầu và trạng thái ôn lại một lần.
  const [opened] = useState({ startAt, again, skipped }), [earned, setEarned] = useState(0);
  // Học tới cuối mà chưa đủ điểm thì làm lại những câu còn thiếu. ready: đã bấm Làm lại.
  const [redo, setRedo] = useState<{ ids: string[]; round: number; ready: boolean } | null>(null);
  const steps = useMemo(() => (redo ? lesson.steps.filter((step) => redo.ids.includes(step.id)) : lesson.steps), [lesson, redo]);
  /** XP thật được cộng từ lúc mở bài, để màn kết thúc báo lại. */
  const real = useRef(0);
  /** Những lượt trả lời máy chủ chưa nhận. Gửi hỏng thì giữ lại, và gửi lần lượt vì XP tính theo thứ tự các lượt. */
  const unsent = useRef<StepAttempt[]>([]), sending = useRef<Promise<void> | null>(null);
  const send = useCallback((): Promise<void> => {
    if (!unsent.current.length) return Promise.resolve();
    sending.current ??= (async () => {
      try {
        for (let next = unsent.current[0]; next; next = unsent.current[0]) {
          const { worth, gained } = await sendAttempt(id, next);
          unsent.current.shift();
          real.current += gained;
          setEarned((now) => now + worth);
        }
      } finally { sending.current = null; }
    })();
    return sending.current;
  }, [id]);
  /** Vì sao chưa hoàn thành được bài. */
  const [trouble, setTrouble] = useState<'unsaved' | 'signedOut' | null>(null);
  /** Đã đúng liền mấy câu trong lần học này. */
  const inRow = useRef(0);
  const onAttempt = useCallback((attempt: StepAttempt) => {
    // Câu bỏ qua không tính là đúng hay sai, nên không cắt chuỗi.
    if (attempt.answer !== null) { if (sound) { if (attempt.correct) chime(inRow.current); else popSound(); } inRow.current = attempt.correct ? inRow.current + 1 : 0; }
    unsent.current.push(attempt);
    // Hỏng giữa bài thì chưa báo, học sinh vẫn học tiếp được. Câu sau hoặc lúc hoàn thành sẽ gửi lại.
    send().catch(() => undefined);
  }, [send, sound]);
  const onPick = useCallback(() => { if (sound) tapSound(); }, [sound]);
  const onStep = useCallback((index: number) => {
    if (sound) snapSound();
    if (!opened.again && !redo) saveStep(id, index);
  }, [id, opened, redo, sound]);
  const finishing = useRef(false);
  const onFinish = async (): Promise<void> => {
    if (finishing.current) return;
    finishing.current = true;
    const fail = (error: unknown): void => { finishing.current = false; setTrouble((error as { code?: string }).code === 'UNAUTHENTICATED' ? 'signedOut' : 'unsaved'); };
    // Máy chủ phải nhận đủ các lượt trả lời rồi mới xét được đã qua bài chưa.
    try { await send(); } catch (error) { fail(error); return; }
    complete.mutate(id, {
      onError: fail,
      onSuccess: ({ redo: ids }) => { setTrouble(null); if (ids.length) setRedo({ ids, round: (redo?.round ?? 0) + 1, ready: false }); else leaveTo(navigate, `/hoc/${id}/xong`, { gained: real.current, first: !opened.again } satisfies FinishState); },
      onSettled: () => { finishing.current = false; },
    });
  };
  return <>
    {trouble
      ? <FinishFrame picture={picture} title={trouble === 'signedOut' ? TEXT.signedOut(voice) : TEXT.unsaved} kid={kid}
          // Đã đăng xuất thì phải đăng nhập trước, nên nút đó đứng trên và nổi bật hơn.
          actions={<>{trouble === 'signedOut' && <a href="/dang-nhap" target="_blank" rel="noreferrer" className="button primary">{TEXT.signIn}</a>}<Button autoFocus kind={trouble === 'signedOut' ? 'quiet' : 'primary'} onClick={() => void onFinish()}>{TEXT.tryAgain}</Button></>}>
          <p className="muted" role="alert">{trouble === 'signedOut' ? TEXT.signedOutNote(voice) : TEXT.unsavedNote(voice)}</p>
        </FinishFrame>
      : redo && !redo.ready
      ? <FinishFrame picture={picture} title={TEXT.redoTitle(redo.ids.length)} kid={kid}
          actions={<><Button autoFocus onClick={() => setRedo({ ...redo, ready: true })}>{TEXT.redo}</Button><UpLink href="/lo-trinh" className="button quiet">{TEXT.backPath}</UpLink></>}>
          <p className="muted">{TEXT.redoNote(voice)}</p>
        </FinishFrame>
      : <Player key={redo?.round ?? 0} lesson={{ ...lesson, steps }} startAt={redo ? 0 : opened.startAt} skipped={redo ? [] : opened.skipped} kid={kid} voice={voice} tools={<CornerTools />}
        exit={<ExitButton note={opened.again ? 'again' : 'saved'} />}
        onPick={onPick} onAttempt={onAttempt} onStep={onStep} onFinish={() => void onFinish()} />}
    <XpCounter earned={earned} sound={sound} />
  </>;
}
