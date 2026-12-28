/** Chỉ được import() từ players.tsx, vì kéo theo three.js và SDK. */
import type { Lab3dLesson } from 'contracts';
import { SHOW_DRAFTS, useLab3d } from '../../data/index.ts';
import { Stars } from '../../lab2d/index.ts';
import { Lab3d, playOf } from '../../lab3d/index.ts';
import { LoadFailed } from '../../shell/index.ts';
import { NotBuilt } from './NotBuilt.tsx';
import type { LessonPlayerProps } from './players.tsx';
import { useLabWiring } from './useLabWiring.tsx';

const stars = (earned: number) => <Stars earned={earned} size={34} />;

export function RobotLab({ id, ...rest }: LessonPlayerProps) {
  const { data: lesson, isError, refetch } = useLab3d(id);
  if (isError && !lesson) return <LoadFailed retry={() => void refetch()} />;
  if (!lesson) return null;
  const play = playOf(lesson);
  // Robot tay và bài có thanh trượt làm hỏng robot nằm ở phần sau của giai đoạn 3.
  if (!play || play.scene.robot === 'arms' || play.faultControls) return <NotBuilt id={id} kind="lab3d" current={!rest.again} />;
  return <RobotRoom lesson={lesson} {...rest} />;
}

function RobotRoom({ lesson, kid, again }: { lesson: Lab3dLesson; kid: boolean; again: boolean }) {
  const { onStars, ...wiring } = useLabWiring(lesson.id, again);
  return <Lab3d lesson={lesson} kid={kid} stars={stars} showFps={SHOW_DRAFTS} onGraded={onStars} {...wiring} />;
}
