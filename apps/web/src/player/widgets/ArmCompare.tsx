import { Choice } from 'ui';
import type { ChoiceWidgetProps } from './types.ts';

export function ArmCompare({ params, options, choice, verdict, onPick }: ChoiceWidgetProps<'armCompare'>) {
  return (
    <div className="compare">
      {params.distancesCm.map((cm, i) => (
        <Choice key={i} className="compare-card" picked={choice === i} verdict={verdict} onClick={() => onPick(i)}>
          <svg viewBox="0 0 340 170" className="stage" aria-hidden="true">
            <path d="M52 56 322 65V79L52 88Z" fill="var(--robot-link)" />
            <circle cx="52" cy="72" r="36" fill="var(--robot-motor)" />
            <circle cx="52" cy="72" r="20" fill="none" stroke="var(--robot-detail)" strokeWidth="4" />
            <circle cx="52" cy="72" r="6" fill="var(--robot-detail)" />
            <path d={`M${52 + cm * 7} 74V114`} stroke="var(--text-muted)" strokeWidth="3" />
            <rect x={29 + cm * 7} y="112" width="46" height="46" rx="7" fill="var(--force)" />
          </svg>
          {options[i]}
        </Choice>
      ))}
    </div>
  );
}
