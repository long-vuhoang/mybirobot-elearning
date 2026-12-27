/** Ba hình không kéo được: ảnh, công thức, robot có đánh dấu khớp. */
import { pictureUrl } from '../../pictures.ts';
import { TEXT } from '../../text.ts';
import type { ChoiceWidgetProps, WidgetProps } from './types.ts';

export const Picture = ({ params }: Pick<WidgetProps<'image'>, 'params'>) => <img className="lesson-image" src={pictureUrl(params.src)} alt={params.alt} />;

export function Formula({ params }: Pick<WidgetProps<'formula'>, 'params'>) {
  return (
    <div className="formula">
      {params.terms.map(({ symbol, meaning, quantity }, i) => (
        <div key={i} className={meaning ? 'term' : 'operator'} data-quantity={quantity}><strong>{symbol}</strong>{meaning && <span>{meaning}</span>}</div>
      ))}
    </div>
  );
}

const ROBOT_SIZE = { biped: [420, 826], arms: [580, 534] } as const;
/** Vòng tròn chỉ hiện sau khi học sinh chọn, để hình không gợi ra đáp án. */
export function RobotJoint({ params, choice }: Pick<ChoiceWidgetProps<'robotJoint'>, 'params' | 'choice'>) {
  const [width, height] = ROBOT_SIZE[params.robot], mark = choice === null ? undefined : params.marks[choice];
  return (
    <div className="robot-joint" style={{ aspectRatio: `${width} / ${height}` }}>
      {(['dark', 'light'] as const).map((theme) => <img key={theme} data-for={theme} loading="lazy" src={pictureUrl(`${params.robot}-${theme}`)} alt={TEXT.robotAlt[params.robot]} />)}
      <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">{mark && <circle key={choice} cx={mark.x} cy={mark.y} r="58" className="joint-mark" />}</svg>
    </div>
  );
}
