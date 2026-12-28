import type { Lab2dLesson } from 'contracts';
import { useCallback, useState } from 'react';
import { Icon } from 'ui';
import { Link, useLocation } from 'wouter';
import { chime } from '../../celebrate/index.ts';
import { readDraft, saveDraft, useLab2d, useMe, useSubmitLab, useVoice } from '../../data/index.ts';
import { Lab2d } from '../../lab2d/index.ts';
import { LoadFailed, ThemeButton } from '../../shell/index.ts';
import type { LessonPlayerProps } from './players.tsx';
import type { ResultState } from './Result.tsx';
import { TEXT } from './text.ts';

export function Lab({ id, ...rest }: LessonPlayerProps) {
  const { data: lesson, isError, refetch } = useLab2d(id);
  if (isError && !lesson) return <LoadFailed retry={() => void refetch()} />;
  return lesson ? <LabRoom lesson={lesson} {...rest} /> : null;
}

function LabRoom({ lesson, kid, again }: { lesson: Lab2dLesson; kid: boolean; again: boolean }) {
  const [, navigate] = useLocation(), { mutate, reset, isPending, isError } = useSubmitLab(lesson.id), voice = useVoice(), me = useMe().data, sound = me?.settings.sound !== 'off', username = me?.username ?? '', { id } = lesson;
  // Nộp xong thì tiến độ đổi trước khi sang màn Kết quả, nên giữ lại trạng thái lúc mở bài.
  const [opened] = useState(() => ({ again, draft: readDraft(username, id) }));
  // Có kết quả mới thì lỗi của lần nộp trước không còn đúng nữa.
  const onTrained = useCallback((stars: number) => { reset(); if (stars > 0 && sound) chime(); }, [reset, sound]);
  return <Lab2d lesson={lesson} kid={kid} voice={voice} draft={opened.draft} tools={<ThemeButton />} submission={isPending ? 'sending' : isError ? 'failed' : 'ready'}
    exit={<Link href="/lo-trinh" className="icon-button" aria-label={TEXT.exitLab}><Icon name="close" size={22} /></Link>}
    onDraft={(payload) => saveDraft(username, id, payload)} onTrained={onTrained}
    onSubmit={(payload, result) => mutate({ payload, stars: result.stars }, { onSuccess: () => navigate(`/hoc/${id}/ket-qua`, { state: { result, first: !opened.again } satisfies ResultState }) })} />;
}
