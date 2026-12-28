import type { Lab2dLesson } from 'contracts';
import { useLab2d, useVoice } from '../../data/index.ts';
import { Lab2d } from '../../lab2d/index.ts';
import { LoadFailed } from '../../shell/index.ts';
import type { LessonPlayerProps } from './players.tsx';
import { useLabWiring } from './useLabWiring.tsx';

export function Lab({ id, ...rest }: LessonPlayerProps) {
  const { data: lesson, isError, refetch } = useLab2d(id);
  if (isError && !lesson) return <LoadFailed retry={() => void refetch()} />;
  return lesson ? <LabRoom lesson={lesson} {...rest} /> : null;
}

function LabRoom({ lesson, kid, again }: { lesson: Lab2dLesson; kid: boolean; again: boolean }) {
  const { onStars, theme: _, ...wiring } = useLabWiring(lesson.id, again), voice = useVoice();
  return <Lab2d lesson={lesson} kid={kid} voice={voice} onTrained={onStars} {...wiring} />;
}
