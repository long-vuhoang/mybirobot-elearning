import type { SubmissionPayload } from 'contracts';
import { useCallback, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { chime } from '../../celebrate/index.ts';
import { readDraft, saveDraft, useMe, useSubmitLab } from '../../data/index.ts';
import type { LabResult } from '../../lab2d/index.ts';
import { ThemeButton } from '../../shell/index.ts';
import { ExitButton } from './ExitButton.tsx';
import type { ResultState } from './Result.tsx';

/** Phần nối giống nhau của các phòng thực hành: bản nháp, tiếng ting ting, nộp bài, sang màn Kết quả. */
export function useLabWiring(id: string, again: boolean) {
  const [, navigate] = useLocation(), { mutate, reset, isPending, isError } = useSubmitLab(id), me = useMe().data, sound = me?.settings.sound !== 'off', username = me?.username ?? '';
  // Nộp xong thì tiến độ đổi trước khi sang màn Kết quả, nên giữ lại trạng thái lúc mở bài.
  // Từ màn Kết quả bấm Làm lại thì mang theo XP đã được cộng, để màn kết thúc báo đủ.
  const [opened] = useState(() => ({ draft: readDraft(username, id), gained: (history.state as Partial<ResultState> | null)?.gained ?? 0, first: (history.state as Partial<ResultState> | null)?.first ?? !again }));
  /** Hai cú bấm dồn một nhịp thì isPending chưa kịp đổi. Nộp hai lần thì lần sau báo 0 XP, đè lên XP thật của lần đầu. */
  const submitting = useRef(false);
  return {
    draft: opened.draft, theme: me?.settings.theme ?? 'dark',
    submission: isPending ? 'sending' as const : isError ? 'failed' as const : 'ready' as const,
    exit: <ExitButton note="draft" />, tools: <ThemeButton />,
    onDraft: useCallback((payload: SubmissionPayload) => saveDraft(username, id, payload), [username, id]),
    // Có kết quả mới thì lỗi của lần nộp trước không còn đúng nữa.
    onStars: useCallback((stars: number) => { reset(); if (stars > 0 && sound) chime(); }, [reset, sound]),
    onSubmit: (payload: SubmissionPayload, result: LabResult) => {
      if (submitting.current) return;
      submitting.current = true;
      mutate({ payload, stars: result.stars }, { onSettled: () => { submitting.current = false; }, onSuccess: (submission) => navigate(`/hoc/${id}/ket-qua`, { state: { result, first: opened.first, gained: opened.gained + submission.gained, submission } satisfies ResultState }) });
    },
  };
}
