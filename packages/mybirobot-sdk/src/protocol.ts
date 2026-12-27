import type { RobotErrorData } from './errors.ts';
import type { RecordingSample, RunReport, Scene, Shape, Warning } from './types.ts';

/** Yêu cầu từ trang web tới Worker mô phỏng. */
export type SimRequest =
  | { op: 'init' }
  | { op: 'load'; scene: Scene }
  | { op: 'reset'; seed: number }
  | { op: 'execute'; name: string; args: Record<string, unknown> }
  | { op: 'cancel' }
  | { op: 'pause' }
  | { op: 'resume' }
  | { op: 'setSpeed'; speed: number }
  | { op: 'getReport' }
  | { op: 'getRecording' }
  | { op: 'dispose' };

export interface SimResponses {
  init: null;
  load: { shapes: Shape[] };
  reset: null;
  execute: object;
  cancel: null;
  pause: null;
  resume: null;
  setSpeed: null;
  getReport: RunReport;
  getRecording: RecordingSample[];
  dispose: null;
}

export type SimRequestMessage = SimRequest & { id: number };
export type SimMessage =
  | { kind: 'reply'; id: number; value: unknown }
  | { kind: 'failure'; id: number; error: RobotErrorData }
  /** `poses` được chuyển quyền sở hữu (transfer), không sao chép. */
  | { kind: 'pose'; time: number; poses: Float32Array }
  | { kind: 'warning'; warning: Warning };

/** Giữa trang web và Worker chạy code học sinh. */
export type StudentInput =
  | { kind: 'run'; code: string }
  | { kind: 'ping' }
  | { kind: 'reply'; id: number; value: unknown }
  | { kind: 'failure'; id: number; error: RobotErrorData };
export type StudentOutput =
  | { kind: 'command'; id: number; name: string; args: Record<string, unknown> }
  | { kind: 'log'; text: string }
  | { kind: 'pong' }
  | { kind: 'finished'; forgotAwait: boolean }
  | { kind: 'crashed'; error: RobotErrorData };
