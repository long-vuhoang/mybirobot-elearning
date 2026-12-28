import type { LessonKind } from 'contracts';
import { Button } from 'ui';
import { Link, useLocation } from 'wouter';
import { SHOW_DRAFTS, useCompleteLesson } from '../../data/index.ts';
import { Notice } from '../../shell/index.ts';
import { TEXT } from './text.ts';

export const BackToPath = () => <Link href="/lo-trinh" className="button primary">{TEXT.backPath}</Link>;

/** Chỉ ở bản duyệt: đi qua bài chưa có màn để xem được các bài phía sau. */
export function SkipLab({ id, show }: { id: string; show: boolean }) {
  const [, navigate] = useLocation(), complete = useCompleteLesson();
  return SHOW_DRAFTS && show ? <Button kind="quiet" disabled={complete.isPending} onClick={() => complete.mutate(id, { onSuccess: () => navigate('/lo-trinh') })}>{TEXT.skipLab}</Button> : null;
}

export const NotBuilt = ({ id, kind, current }: { id: string; kind: LessonKind; current: boolean }) => (
  <Notice title={TEXT.notBuilt} note={TEXT.notBuiltNote[kind]}><SkipLab id={id} show={current} /><BackToPath /></Notice>
);

/** Mã của một phòng thực hành không tải được, thường vì mất mạng hoặc web vừa có bản mới. */
export const PartFailed = () => <Notice title={TEXT.partFailed} note={TEXT.partFailedNote}><Button onClick={() => location.reload()}>{TEXT.reload}</Button><BackToPath /></Notice>;
