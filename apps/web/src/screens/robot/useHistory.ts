/** Các bước trang trí của hai robot, để hoàn tác. Mỗi robot một lịch sử riêng. */
import type { RobotLook, RobotLooks, RobotName } from 'contracts';
import { useCallback, useState } from 'react';
import { BARE } from '../../scene3d/index.ts';

const MOST_STEPS = 60;
export interface History { look: RobotLook; looks: Record<RobotName, RobotLook>; canUndo: boolean; change(next: RobotLook): void; undo(): void }
export function useHistory(name: RobotName, saved: RobotLooks): History {
  const [steps, setSteps] = useState<Record<RobotName, RobotLook[]>>(() => ({ biped: [saved.biped ?? BARE], arms: [saved.arms ?? BARE] }));
  return {
    look: steps[name].at(-1)!, looks: { biped: steps.biped.at(-1)!, arms: steps.arms.at(-1)! }, canUndo: steps[name].length > 1,
    change: useCallback((next) => setSteps((all) => ({ ...all, [name]: [...all[name].slice(1 - MOST_STEPS), next] })), [name]),
    undo: useCallback(() => setSteps((all) => (all[name].length > 1 ? { ...all, [name]: all[name].slice(0, -1) } : all)), [name]),
  };
}
