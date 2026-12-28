import { pictureUrl } from '../pictures/index.ts';
import { TEXT } from './text.ts';
import type { WidgetProps } from './types.ts';

const ROBOT_SIZE = { biped: [420, 826], arms: [580, 534] } as const;

/** Vòng tròn chỉ hiện sau khi học sinh chọn, để hình không gợi ra đáp án. */
export function RobotJoint({ params, choice }: WidgetProps<'robotJoint'>) {
  const [width, height] = ROBOT_SIZE[params.robot], mark = choice === null ? undefined : params.marks[choice];
  return (
    <div className="robot-joint" style={{ aspectRatio: `${width} / ${height}` }}>
      {(['dark', 'light'] as const).map((theme) => <img key={theme} data-for={theme} loading="lazy" src={pictureUrl(`${params.robot}-${theme}`)} alt={TEXT.robotAlt[params.robot]} />)}
      <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">{mark && <circle key={choice} cx={mark.x} cy={mark.y} r="58" className="joint-mark" />}</svg>
    </div>
  );
}
