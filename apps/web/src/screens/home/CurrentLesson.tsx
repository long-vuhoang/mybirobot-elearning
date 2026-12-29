/** Thẻ bài đang học, có nút vào học. */
import type { Course, Progress } from 'contracts';
import { useEffect } from 'react';
import { Link } from 'wouter';
import { findLesson, hueOf, lessonsOf, prefetchLesson, useVoice } from '../../data/index.ts';
import { pictureUrl } from '../../pictures/index.ts';
import { TEXT } from './text.ts';

/** Thay cho thẻ bài đang học khi học sinh đã xong cả lộ trình. */
export const AllDone = () => <div className="card current" data-hue="1"><h2>{TEXT.allDone(useVoice())}</h2></div>;

export function CurrentLesson({ course, progress, kid }: { course: Course; progress: Progress; kid: boolean }) {
  const { next } = progress, found = findLesson(course, next?.lessonId);
  const ready = found?.lesson.kind === 'theory' && found.lesson.status === 'ready' ? found.lesson.id : null;
  useEffect(() => { if (ready) void prefetchLesson(ready); }, [ready]);
  if (!found || !next) return null;
  // Đường học ngắn của tài khoản demo có lúc mở hai bài để chọn. Học sinh thường thì chỉ có một.
  const { chapter, chapterIndex, lesson } = found, others = lessonsOf(course).filter(({ id }) => id !== lesson.id && progress.lessons[id]?.status === 'current');
  return (
    <div className="card current" data-hue={hueOf(chapterIndex)} data-kid={kid || undefined}>
      <div className="current-text">
        <span className="current-chapter">{TEXT.chapterLine(chapterIndex + 1, chapter.title)}</span>
        <h2>{lesson.title}</h2>
        {lesson.ask && <p className="muted">{lesson.ask}</p>}
        {next.steps > 1 && (
          <div className="current-steps">
            <div role="progressbar" aria-label={TEXT.lessonProgress} aria-valuenow={next.stepIndex} aria-valuemin={0} aria-valuemax={next.steps}><i style={{ width: `${(next.stepIndex / next.steps) * 100}%` }} /></div>
            <span className="muted small">{TEXT.stepOf(next.stepIndex + 1, next.steps)}</span>
          </div>
        )}
        <Link href={`/hoc/${lesson.id}`} className="button primary" data-tour="continue">{TEXT.continue}</Link>
        {others.map(({ id, title }) => <Link key={id} href={`/hoc/${id}`} className="button quiet current-other">{TEXT.orLearn(title)}</Link>)}
      </div>
      <img src={pictureUrl(lesson.picture)} alt="" width={190} height={190} />
    </div>
  );
}
