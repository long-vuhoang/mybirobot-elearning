/** Ba núm của mạng nơ-ron, chỉ có ở bài THPT. Mỗi thanh trượt đi qua các mức cho sẵn, không nhận số tùy ý. */
import type { NetworkSettings } from 'contracts';
import { NETWORK_CHOICES } from 'contracts/network';
import { Slider } from 'ui';
import { TEXT } from './text.ts';
import type { Env } from 'grading/lab2d';

const NAMES = ['hidden', 'learningRate', 'games'] as const;

export function Knobs({ env, network, disabled, onChange }: { env: Env; network: NetworkSettings; disabled: boolean; onChange(network: NetworkSettings): void }) {
  return (
    <div className="lab-knobs" role="group" aria-label={TEXT.network}>
      {NAMES.map((name) => {
        const choices: readonly number[] = NETWORK_CHOICES[env][name], text = TEXT.knobValue(network[name]);
        return (
          <div key={name}>
            <div><span>{TEXT.knobs[name]}</span><b>{text}</b></div>
            <Slider label={TEXT.knobs[name]} valueText={text} min={0} max={choices.length - 1} step={1} value={choices.indexOf(network[name])} disabled={disabled} onChange={(at) => onChange({ ...network, [name]: choices[at] })} />
          </div>
        );
      })}
    </div>
  );
}
