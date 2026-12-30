/** Nhật ký: ai đã làm gì với tài khoản học sinh của trường, lúc nào. */
import type { AuditEntry } from 'contracts';
import { Button } from 'ui';
import { useSchoolAudit } from '../../data/index.ts';
import { Loaded } from './parts.tsx';
import { TEXT } from './text.ts';

/** Giờ Việt Nam, dù máy của quản trị đặt múi giờ nào. */
const CLOCK = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const timeOf = (at: string): string => { const part = Object.fromEntries(CLOCK.formatToParts(new Date(at)).map(({ type, value }) => [type, value])); return `${part.day}/${part.month}/${part.year}, ${part.hour}:${part.minute}`; };
/** Đặt lại mật khẩu mà không có người làm là lệnh trên máy chủ, dành cho chính tài khoản quản trị. */
const workOf = ({ action, actor, student, count, className, poll }: AuditEntry): string => (action === 'poll_add' || action === 'poll_edit' || action === 'poll_delete' || action === 'poll_open' || action === 'poll_close' ? TEXT.audit[action](poll ?? TEXT.audit.gonePoll, className ?? TEXT.audit.goneRoom) : action === 'survey_open' || action === 'survey_close' ? TEXT.audit[action](className ?? TEXT.audit.goneRoom) : action === 'reset_password' && actor === null ? TEXT.audit.resetAdmin : action === 'roster' || action === 'reissue' ? TEXT.audit[action](count ?? 0) : action === 'delete' ? TEXT.audit.delete : TEXT.audit[action](student ?? TEXT.audit.gone));

export function Audit() {
  const log = useSchoolAudit(), { hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = log;
  return (
    <main className="ad-main">
      <div><h1>{TEXT.audit.title}</h1><p className="muted">{TEXT.audit.note}</p></div>
      <Loaded from={{ ...log, data: log.data?.pages.flat() }}>{(entries) => (entries.length ? (
        <>
          <div className="ad-list"><table>
            <thead><tr><th>{TEXT.audit.when}</th><th>{TEXT.audit.what}</th><th className="ad-wide">{TEXT.audit.who}</th></tr></thead>
            <tbody>{entries.map((entry) => <tr key={entry.id}><td className="ad-when">{timeOf(entry.at)}</td><td>{workOf(entry)}</td><td className="ad-wide ad-when">{entry.actor ?? TEXT.audit.operator}</td></tr>)}</tbody>
          </table></div>
          {isFetchNextPageError && <p className="form-error" role="alert">{log.error?.message}</p>}
          {hasNextPage && <div className="ad-row"><Button kind="quiet" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>{TEXT.audit.more}</Button></div>}
        </>
      ) : <p className="muted">{TEXT.audit.empty}</p>)}</Loaded>
    </main>
  );
}
