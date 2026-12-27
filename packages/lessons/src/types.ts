import type { Faults, Scene } from 'mybirobot-sdk';

/** Điều kiện đạt 1 sao, tính bằng trạng thái thật trong mô phỏng. */
export type Check =
  | { kind: 'finish' }
  | { kind: 'reachGoal' }
  | { kind: 'returnToStart'; within: number; minPath: number }
  | { kind: 'liftObject'; object: string; height: number }
  | { kind: 'jointsNear'; pose: Record<string, number>; tolerance: number }
  | { kind: 'useCommands'; commands: string[] };

export type FaultControl = { [K in Exclude<keyof Faults, 'jointOffset'>]: { fault: K; label: string; min: number; max: number; step: number; value: number } }[Exclude<keyof Faults, 'jointOffset'>];

export interface Lesson {
  id: string;
  level: 'Cấp 1' | 'Cấp 2' | 'Cấp 3';
  title: string;
  /** ready: chạy được trong web mẫu và có lời giải trong solutions.ts để kiểm thử. planned: mới có nội dung. */
  status: 'ready' | 'planned';
  what: string;
  who: string;
  why: string;
  how: string;
  /** Các phần dưới chỉ cần khi status là ready. */
  play?: {
    mode: 'blocks' | 'code';
    scene: Scene;
    /** Tên khối trong packages/blockly-bridge/src/blocks.ts, xếp theo thứ tự hiện ra. */
    blocks?: string[];
    faultControls?: FaultControl[];
    starterCode?: string;
    checks: Check[];
    /** Các seed phải đạt khi kiểm thử. */
    seeds?: number[];
  };
}
