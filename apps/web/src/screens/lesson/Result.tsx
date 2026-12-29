import type { Level, Submission } from 'contracts';
import { Icon } from 'ui';
import { Link, Redirect } from 'wouter';
import { useHistoryState } from 'wouter/use-browser-location';
import { findLesson, useCourse, useVoice } from '../../data/index.ts';
import { type LabResult, Stars } from '../../lab2d/index.ts';
import { pictureUrl } from '../../pictures/index.ts';
import { LoadFailed, MailButton, UpLink } from '../../shell/index.ts';
import type { FinishState } from './Finish.tsx';
import { ReviewResult } from './ReviewResult.tsx';
import { TEXT } from './text.ts';
import { useOfficial } from './useOfficial.ts';
import './result.css';

/** Kết quả đi theo lịch sử trình duyệt nên tải lại trang vẫn còn. Phần còn lại chuyển tiếp cho màn kết thúc. */
export interface ResultState extends FinishState { result: LabResult; /** Bài nộp, để hỏi xem đã chấm lại xong chưa. */ submission: Submission }

export function Result({ id, level }: { id: string; level: Level }) {
  const { data } = useCourse(level);
  return data && findLesson(data.course, id)?.lesson.kind === 'review' ? <ReviewResult id={id} level={level} /> : <LabResultRoom id={id} level={level} />;
}

function LabResultRoom({ id, level }: { id: string; level: Level }) {
  const state = useHistoryState() as Partial<ResultState> | null, { data, failed, retry } = useCourse(level), result = state?.result, official = useOfficial(state), voice = useVoice();
  if (failed) return <LoadFailed retry={retry} />;
  if (!data) return null;
  const lesson = findLesson(data.course, id)?.lesson, { stars, waiting, settled, changed } = official;
  // Làm lại thì mang theo XP đã chốt. Sang màn kết thúc thì mang cả bài nộp, vì có thể vẫn đang chấm.
  const carried: FinishState = { gained: official.gained, first: !!state?.first };
  // Mở thẳng đường dẫn này, chưa nộp gì, thì vào bài để làm.
  if (!result || !lesson) return <Redirect to={`/hoc/${id}`} replace />;
  // Bài này có thể đã xong từ lần nộp trước, khi đó vẫn đi tiếp được.
  const undone = settled && stars === 0 && data.progress.lessons[id]?.status !== 'done';
  const title = !changed ? result.title : stars === 0 ? TEXT.regradedNone : (stars > result.stars ? TEXT.regradedMore : TEXT.regradedLess)(stars);
  return (
    <div className="result" data-kid={level === 'lop5' || undefined}>
      <MailButton corner />
      <main className="result-frame">
        <div className="result-body scalable">
          <img src={pictureUrl(lesson.picture)} alt="" />
          {/* Bài kiểm định do máy chủ chấm nên tiếng sao kêu lúc sang màn này. Bài 2D, 3D thì sao đã đếm ở phòng thực hành rồi. */}
          <Stars key={stars} earned={stars} size={52} counting={!!state?.submission?.verify && !changed} />
          <p className="result-grading" role="status" data-waiting={waiting || undefined}>
            {waiting && <><i aria-hidden="true" /><strong>{TEXT.regrading}</strong> {TEXT.regradingNote(voice)}</>}
            {settled && !changed && <><Icon name="check" size={20} /><strong>{TEXT.regraded}</strong></>}
            {changed && <span className="sr-only">{title}</span>}
          </p>
          <h1>{title}</h1>
          {/* Các số đo bên dưới là của máy học sinh, không còn khớp với số sao vừa đổi. */}
          {changed ? <p className="result-why">{official.message || TEXT.regradedWhy(voice)}</p> : <ul>{result.lines.map(({ label, value, passed }) => <li key={label} data-passed={passed || undefined}>
            {passed ? <Icon name="check" size={24} /> : <i aria-hidden="true" />}<span className="sr-only">{passed ? TEXT.passed : TEXT.notPassed}: </span><span>{label}</span><strong>{value}</strong>
          </li>)}</ul>}
          {/* Câu nối với robot thật chỉ hợp khi đã làm được. */}
          {/* Bài kiểm định thì đây là lời giải thích của máy chủ, chưa đạt lại càng cần. */}
          {(stars > 0 || state?.submission?.verify) && <p className="muted">{result.closing}</p>}
        </div>
        <div className="result-actions scalable">
          {undone ? <UpLink href="/lo-trinh" className="button quiet">{TEXT.backPath}</UpLink> : <Link href={`/hoc/${id}`} replace state={carried} className="button quiet">{state?.submission?.verify?.note === 'waiting' ? TEXT.again[0] : TEXT.again[stars]}</Link>}
          {undone ? <Link href={`/hoc/${id}`} replace state={carried} className="button primary">{TEXT.again[0]}</Link> : <Link href={`/hoc/${id}/xong`} replace state={state} className="button primary">{TEXT.onward}</Link>}
        </div>
      </main>
    </div>
  );
}
