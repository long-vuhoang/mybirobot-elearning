/** Các thanh trượt để học sinh làm khó robot. Nhãn và khoảng giá trị lấy từ bài của SDK. */
import type { FaultControl } from 'lessons';
import { Slider } from 'ui';
import type { FaultValues } from './faults.ts';
import { TEXT } from './text.ts';

export function FaultPanel({ controls, values, disabled, onChange }: { controls: readonly FaultControl[]; values: FaultValues; disabled: boolean; onChange(values: FaultValues): void }) {
  return (
    <div className="bot-faults" role="group" aria-label={TEXT.faults}>
      {controls.map(({ fault, label, min, max, step, value: normal }) => {
        const value = values[fault] ?? normal, text = TEXT.faultValue(value);
        return (
          <div key={fault}>
            <div><strong>{label}</strong><span>{text}</span></div>
            <Slider label={label} valueText={text} min={min} max={max} step={step} value={value} disabled={disabled} onChange={(next) => onChange({ ...values, [fault]: next })} />
          </div>
        );
      })}
    </div>
  );
}
