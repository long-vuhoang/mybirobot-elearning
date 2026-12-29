/** Chỉ được import() từ players.tsx, vì kéo theo three.js và SDK. */
import type { Lab3dLesson } from 'contracts';
import { SHOW_DRAFTS, useLab3d } from '../../data/index.ts';
import { Stars } from '../../lab2d/index.ts';
import { Lab3d, playOf } from '../../lab3d/index.ts';
import { LoadFailed } from '../../shell/index.ts';
import { NotBuilt } from './NotBuilt.tsx';
import type { LessonPlayerProps } from './players.tsx';
import { useLabWiring } from './useLabWiring.tsx';

export { warmUp } from '../../lab3d/index.ts';

const stars = (earned: number) => <Stars earned={earned} size={34} counting />;

export function RobotLab({ id, ...rest }: LessonPlayerProps) {
  const { data: lesson, isError, refetch } = useLab3d(id);
  if (isError && !lesson) return <LoadFailed retry={() => void refetch()} />;
  if (!lesson) return null;
  // Bài mà SDK mới có ý tưởng thì chưa có cảnh để chạy.
  if (!playOf(lesson)) return <NotBuilt id={id} kind="lab3d" current={!rest.again} />;
  return <RobotRoom lesson={lesson} {...rest} />;
}

function RobotRoom({ lesson, kid, again, opened }: { lesson: Lab3dLesson; kid: boolean; again: boolean; opened: boolean }) {
  const { onStars, ...wiring } = useLabWiring(lesson, again);
  return <Lab3d lesson={lesson} opened={opened} kid={kid} stars={stars} showFps={SHOW_DRAFTS} onGraded={onStars} {...wiring} />;
}
