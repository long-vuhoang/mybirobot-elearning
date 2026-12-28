import type { Level } from 'contracts';
import { Icon } from 'ui';
import { Link, Redirect } from 'wouter';
import { useHistoryState } from 'wouter/use-browser-location';
import { findLesson, useCourse } from '../../data/index.ts';
import { type LabResult, Stars } from '../../lab2d/index.ts';
import { pictureUrl } from '../../pictures/index.ts';
import { LoadFailed } from '../../shell/index.ts';
import { TEXT } from './text.ts';
import './result.css';

/** Kết quả đi theo lịch sử trình duyệt nên tải lại trang vẫn còn. first: lần đầu xong bài, Lộ trình sẽ tung pháo giấy. */
export interface ResultState { result: LabResult; first: boolean }

export function Result({ id, level }: { id: string; level: Level }) {
  const state = useHistoryState() as Partial<ResultState> | null, { data, failed, retry } = useCourse(level), result = state?.result;
  if (failed) return <LoadFailed retry={retry} />;
  if (!data) return null;
  const lesson = findLesson(data.course, id)?.lesson;
  // Mở thẳng đường dẫn này, chưa nộp gì, thì vào bài để làm.
  if (!result || !lesson) return <Redirect to={`/hoc/${id}`} replace />;
  return (
    <div className="result" data-kid={level === 'lop5' || undefined}>
      <main className="result-frame">
        <div className="result-body scalable">
          <img src={pictureUrl(lesson.picture)} alt={TEXT.resultPicture} />
          <Stars earned={result.stars} size={52} />
          <h1>{result.title}</h1>
          <ul>{result.lines.map(({ label, value, passed }) => <li key={label} data-passed={passed || undefined}>
            {passed ? <Icon name="check" size={24} /> : <i aria-hidden="true" />}<span className="sr-only">{passed ? TEXT.passed : TEXT.notPassed}: </span><span>{label}</span><strong>{value}</strong>
          </li>)}</ul>
          <p className="muted">{result.closing}</p>
        </div>
        <div className="result-actions scalable">
          <Link href={`/hoc/${id}`} className="button quiet">{TEXT.again[result.stars]}</Link>
          <Link href="/lo-trinh" state={{ finished: id, first: state?.first }} className="button primary">{TEXT.nextLesson}</Link>
        </div>
      </main>
    </div>
  );
}
