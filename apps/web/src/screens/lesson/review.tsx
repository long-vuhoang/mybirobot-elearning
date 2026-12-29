/** Bài ôn chương: nối trình phát câu ôn với máy chủ. */
import type { ReviewAnswer } from 'contracts';
import { useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { chime, popSound, reviewSound, snapSound, tapSound } from '../../celebrate/index.ts';
import { answerReview, useFinishReview, useMe, useReview, useVoice } from '../../data/index.ts';
import { type Problem, ReviewPlayer } from '../../player/index.ts';
import { leaveTo, LoadFailed, ThemeButton } from '../../shell/index.ts';
import { ExitButton } from './ExitButton.tsx';
import type { LessonPlayerProps } from './players.tsx';
import type { ReviewResultState } from './ReviewResult.tsx';
import { TEXT } from './text.ts';

export function ReviewRoom({ id, chapter, kid, again }: LessonPlayerProps) {
  const { data: review, isError, refetch } = useReview(chapter.id), finish = useFinishReview(), [, navigate] = useLocation(), voice = useVoice(), sound = useMe().data?.settings.sound !== 'off';
  // Nộp xong thì tiến độ đổi trước khi sang màn điểm, nên giữ lại trạng thái lúc mở bài.
  const [first] = useState(!again), /** Đã đúng liền mấy câu. */ inRow = useRef(0);
  if (!review) return isError ? <LoadFailed retry={() => void refetch()} /> : null;

  /** Câu đã chọn vẫn nằm trên màn, nên học sinh chỉ cần bấm Thử lại. */
  const problemOf = (error: unknown, title: string): Problem => {
    const { code } = error as { code?: string };
    if (code === 'UNAUTHENTICATED') return { title: TEXT.signedOut(voice), text: TEXT.signedOutNote(voice), action: <a href="/dang-nhap" target="_blank" rel="noreferrer" className="button quiet">{TEXT.signIn}</a> };
    // Ngân hàng câu vừa đổi thì máy chủ bỏ lần ôn này. Mở lần mới, trình phát dựng lại theo mã của nó.
    if (code === 'NOT_FOUND') { void refetch(); return { title: TEXT.reviewChanged, text: TEXT.reviewChangedNote(voice) }; }
    return { title, text: TEXT.unsavedNote(voice) };
  };
  const onAnswer = async (questionId: string, answer: number): Promise<ReviewAnswer | Problem> => {
    try {
      const result = await answerReview(review, id, questionId, answer);
      if (sound) { if (result.correct) chime(inRow.current); else popSound(); }
      inRow.current = result.correct ? inRow.current + 1 : 0;
      return result;
    } catch (error) { return problemOf(error, TEXT.unsentAnswer); }
  };
  const onFinish = async (): Promise<Problem | null> => {
    try {
      const { correct, weakLessons } = await finish.mutateAsync(review.id);
      // Phát ở đây chứ không ở màn điểm, để lùi, tiến hay tải lại màn đó không kêu lần nữa.
      if (sound) reviewSound();
      leaveTo(navigate, `/hoc/${id}/ket-qua`, { review: { correct, weakLessons }, first } satisfies ReviewResultState);
      return null;
    } catch (error) { return problemOf(error, TEXT.unsentReview); }
  };
  return <ReviewPlayer key={review.id} review={review} chapterNo={chapter.no} kid={kid} exit={<ExitButton note="saved" />} tools={<ThemeButton />}
    onPick={() => { if (sound) tapSound(); }} onStep={() => { if (sound) snapSound(); }} onAnswer={onAnswer} onFinish={onFinish} />;
}
