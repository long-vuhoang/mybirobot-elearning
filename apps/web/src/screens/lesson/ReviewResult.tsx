/** Màn điểm chương sau khi nộp bài ôn. Lớp 5 chỉ thấy lời nhận xét. */
import type { Level, ReviewFinish } from 'contracts';
import { useState } from 'react';
import { Link, Redirect } from 'wouter';
import { useHistoryState } from 'wouter/use-browser-location';
import { findLesson, scoreParts, useCourse, useSettledScore, useVoice } from '../../data/index.ts';
import { pictureUrl } from '../../pictures/index.ts';
import { LoadFailed, MailButton, UpLink } from '../../shell/index.ts';
import type { SurveyState } from './Survey.tsx';
import { TEXT } from './text.ts';
import './result.css';
import './score.css';

/** Đi theo lịch sử trình duyệt nên tải lại trang vẫn còn. Điểm thì luôn lấy từ tiến độ, vì máy chấm có thể đổi nó. */
export interface ReviewResultState { review: Omit<ReviewFinish, 'progress'>; first: boolean }

export function ReviewResult({ id, level }: { id: string; level: Level }) {
  const state = useHistoryState() as Partial<ReviewResultState> | null, { data, failed, retry } = useCourse(level), voice = useVoice(), [since] = useState(() => Date.now());
  const found = data && findLesson(data.course, id), score = found && data.progress.chapters[found.chapter.id], waiting = !!score?.provisional;
  useSettledScore(waiting, since);
  if (failed) return <LoadFailed retry={retry} />;
  if (!data) return null;
  // Mở thẳng đường dẫn này, chưa nộp gì, thì vào bài để làm.
  if (!found || !score || !state?.review) return <Redirect to={`/hoc/${id}`} replace />;
  const { chapter, chapterIndex, lesson } = found, { review } = state, kid = level === 'lop5', parts = scoreParts(score), best = score.correct ?? 0, now = review.correct ?? best;
  const revisit = review.weakLessons.flatMap((weak) => findLesson(data.course, weak)?.lesson ?? []);
  return (
    <div className="result score-page" data-kid={kid || undefined}>
      <MailButton corner />
      <main className="result-frame">
        <div className="result-body scalable">
          <img src={pictureUrl(lesson.picture)} alt="" />
          {kid ? <h1 className="score-label">{score.label}</h1> : <p className="score-number"><strong>{score.label}</strong>{parts && <span>{TEXT.outOfTen}</span>}</p>}
          <p className="result-grading" role="status" data-waiting={waiting || undefined}>{waiting && <><i aria-hidden="true" />{!kid && <strong>{TEXT.scoreWaiting}</strong>} {kid ? TEXT.kidWaitingNote : TEXT.scoreWaitingNote}</>}</p>
          {kid ? <p>{TEXT.chapterReviewed(voice, chapter.title)}</p> : <h1>{TEXT.chapterScore(chapterIndex + 1, chapter.title)}</h1>}
          {parts && <ul>
            <li><span>{now < best ? TEXT.reviewPartBest(now, best, score.questions) : TEXT.reviewPart(best, score.questions)}</span><strong>{TEXT.pointsOf(parts.review.points, parts.review.most)}</strong></li>
            <li><span>{TEXT.practicePart(score.stars, score.maxStars)}</span><strong>{TEXT.pointsOf(parts.practice.points, parts.practice.most)}</strong></li>
          </ul>}
          {revisit.length > 0 && <section className="score-revisit" aria-labelledby="score-revisit">
            <p id="score-revisit" className="muted">{(kid ? TEXT.kidRevisit : TEXT.revisit)(voice)}</p>
            <div>{revisit.map(({ id: weak, title, picture }) => <Link key={weak} href={`/hoc/${weak}`}><img src={pictureUrl(picture)} alt="" /><span>{title}</span><strong>{TEXT.practiceAgain}</strong></Link>)}</div>
          </section>}
        </div>
        <div className="result-actions scalable">
          <Link href={`/hoc/${id}`} replace className="button quiet">{!kid && best < score.questions ? TEXT.reviewForMore : TEXT.reviewAgain}</Link>
          {data.progress.survey === chapter.id
            ? <Link href={`/hoc/${id}/y-kien`} replace state={{ finished: id, first: !!state.first } satisfies SurveyState} className="button primary">{TEXT.onward}</Link>
            : <UpLink href="/lo-trinh" state={{ finished: id, first: !!state.first }} className="button primary">{TEXT.onward}</UpLink>}
        </div>
      </main>
    </div>
  );
}
