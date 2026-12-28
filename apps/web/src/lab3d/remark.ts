/** Câu ở dải đáy sau khi robot chạy xong, và nội dung màn Kết quả. */
import type { Evidence, Graded } from 'grading/lab3d';
import type { Check, FaultControl } from 'lessons';
import { changedFaults } from './faults.ts';
import { TEXT } from './text.ts';
import { deadZoneOf } from './velocity.ts';

export interface Remark { tone: 'ok' | 'retry'; title: string; text: string }

export function remarkOn({ stars, lines, message }: Graded, { scene, report, recording, blocks }: Evidence, checks: readonly Check[]): Remark {
  const say = TEXT.remark, { error } = report;
  if (error) return { tone: 'retry', title: error.line ? say.atLine(error.line, error.message) : error.message, text: say.errorNote };
  if (!stars) {
    // Bài khối dành cho lớp nhỏ: nói ngắn trước, số đo sau, như màn mẫu.
    if (blocks !== null) return { tone: 'retry', title: scene.goal ? say.notThere : say.notDone, text: TEXT.inBlocks(message) };
    const zone = deadZoneOf(recording);
    return { tone: 'retry', title: message, text: zone ? say.deadZone(zone.command) : say.notYet };
  }
  const missing = lines.find(({ passed }) => !passed), away = lines[0]!.measured;
  return { tone: 'ok', title: away === null ? say.passed : say.passedGoal(away), text: missing ? say.nextStar(TEXT.rule(missing.rule, checks, scene.goal?.radius), missing.message) : say.allStars };
}

/** Bài có thanh trượt làm khó robot: robot ngã là điều cần tìm ra, không phải là làm sai. */
export function remarkOnFaults(graded: Graded, first: Evidence, checks: readonly Check[], controls: readonly FaultControl[]): Remark {
  const say = TEXT.remark, { error } = first.report, fell = error?.code === 'FELL', changed = changedFaults(controls, first.scene);
  if (error && !fell) return remarkOn(graded, first, checks);
  if (!graded.stars) return { tone: 'retry', title: say.notDone, text: TEXT.inBlocks(graded.message) };
  const title = fell ? error.message.replace(/\.$/, '') : say.stayedUp;
  if (!changed.length) return { tone: 'ok', title, text: say.nothingChanged };
  const next = changed.length > 1 ? say.oneAtATime : fell ? say.findEdge : say.pushMore;
  return { tone: 'ok', title, text: `${say.trying(changed.map(({ control, value }) => TEXT.fault(control.label, value)))} ${next}` };
}

export interface LabResult { stars: number; title: string; lines: { label: string; value: string; passed: boolean }[]; closing: string }
export function resultOf({ stars, lines }: Graded, { scene }: Pick<Evidence, 'scene'>, checks: readonly Check[]): LabResult {
  return {
    stars, title: scene.goal ? TEXT.result.goalTitle : TEXT.result.title, closing: TEXT.result.closing,
    lines: lines.map(({ rule, passed, measured }) => ({ passed, label: TEXT.rule(rule, checks, scene.goal?.radius), value: TEXT.measured(rule, measured, passed) })),
  };
}
