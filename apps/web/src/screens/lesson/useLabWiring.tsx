import type { SubmissionPayload } from 'contracts';
import { useCallback, useState } from 'react';
import { Icon } from 'ui';
import { Link, useLocation } from 'wouter';
import { chime } from '../../celebrate/index.ts';
import { readDraft, saveDraft, useMe, useSubmitLab } from '../../data/index.ts';
import type { LabResult } from '../../lab2d/index.ts';
import { ThemeButton } from '../../shell/index.ts';
import type { ResultState } from './Result.tsx';
import { TEXT } from './text.ts';

/** Phần nối giống nhau của các phòng thực hành: bản nháp, tiếng ting ting, nộp bài, sang màn Kết quả. */
export function useLabWiring(id: string, again: boolean) {
  const [, navigate] = useLocation(), { mutate, reset, isPending, isError } = useSubmitLab(id), me = useMe().data, sound = me?.settings.sound !== 'off', username = me?.username ?? '';
  // Nộp xong thì tiến độ đổi trước khi sang màn Kết quả, nên giữ lại trạng thái lúc mở bài.
  const [opened] = useState(() => ({ again, draft: readDraft(username, id) }));
  return {
    draft: opened.draft, theme: me?.settings.theme ?? 'dark',
    submission: isPending ? 'sending' as const : isError ? 'failed' as const : 'ready' as const,
    exit: <Link href="/lo-trinh" className="icon-button" aria-label={TEXT.exitLab}><Icon name="close" size={22} /></Link>, tools: <ThemeButton />,
    onDraft: useCallback((payload: SubmissionPayload) => saveDraft(username, id, payload), [username, id]),
    // Có kết quả mới thì lỗi của lần nộp trước không còn đúng nữa.
    onStars: useCallback((stars: number) => { reset(); if (stars > 0 && sound) chime(); }, [reset, sound]),
    onSubmit: (payload: SubmissionPayload, result: LabResult) => mutate({ payload, stars: result.stars }, { onSuccess: () => navigate(`/hoc/${id}/ket-qua`, { state: { result, first: !opened.again } satisfies ResultState }) }),
  };
}
