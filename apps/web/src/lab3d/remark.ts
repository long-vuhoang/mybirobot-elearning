/** Câu ở dải đáy sau khi robot chạy xong, và nội dung màn Kết quả. */
import type { Check } from 'lessons';
import type { Evidence, Graded } from './grade.ts';
import { TEXT } from './text.ts';
import { deadZoneOf } from './velocity.ts';

export interface Remark { tone: 'ok' | 'retry'; title: string; text: string }

export function remarkOn({ stars, lines, message }: Graded, { scene, report, recording, blocks }: Evidence, checks: readonly Check[]): Remark {
  const say = TEXT.remark, { error } = report;
  if (error) return { tone: 'retry', title: error.line ? say.atLine(error.line, error.message) : error.message, text: say.errorNote };
  if (!stars) {
    // Bài khối dành cho lớp nhỏ: nói ngắn trước, số đo sau, như màn mẫu.
    if (blocks !== null) return { tone: 'retry', title: scene.goal ? say.notThere : say.notDone, text: message };
    const zone = deadZoneOf(recording);
    return { tone: 'retry', title: message, text: zone ? say.deadZone(zone.command) : say.notYet };
  }
  const missing = lines.find(({ passed }) => !passed), away = lines[0]!.measured;
  return { tone: 'ok', title: away === null ? say.passed : say.passedGoal(away), text: missing ? say.nextStar(TEXT.rule(missing.rule, checks, scene.goal?.radius), missing.message) : say.allStars };
}

export interface LabResult { stars: number; title: string; lines: { label: string; value: string; passed: boolean }[]; closing: string }
export function resultOf({ stars, lines }: Graded, { scene }: Pick<Evidence, 'scene'>, checks: readonly Check[]): LabResult {
  return {
    stars, title: scene.goal ? TEXT.result.goalTitle : TEXT.result.title, closing: TEXT.result.closing,
    lines: lines.map(({ rule, passed, measured }) => ({ passed, label: TEXT.rule(rule, checks, scene.goal?.radius), value: TEXT.measured(rule, measured, passed) })),
  };
}
