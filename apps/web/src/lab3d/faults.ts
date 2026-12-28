/** Thanh trượt làm khó robot. Chỉ để học sinh thử, không ảnh hưởng tới số sao. */
import type { FaultControl } from 'lessons';
import type { Scene } from 'mybirobot-sdk';

export type FaultValues = Partial<Record<FaultControl['fault'], number>>;
/** Những thanh trượt đang khác mức bình thường trong một cảnh. */
export const changedFaults = (controls: readonly FaultControl[], { faults }: Scene): { control: FaultControl; value: number }[] =>
  controls.flatMap((control) => { const value = faults?.[control.fault] ?? control.value; return value === control.value ? [] : [{ control, value }]; });
/** Cảnh sau khi học sinh kéo thanh trượt. Mọi thanh ở mức bình thường thì trả lại chính cảnh gốc. */
export function sceneWithFaults(scene: Scene, controls: readonly FaultControl[], values: FaultValues): Scene {
  const tried = { ...scene, faults: { ...scene.faults, ...values } };
  return changedFaults(controls, tried).length ? tried : scene;
}
