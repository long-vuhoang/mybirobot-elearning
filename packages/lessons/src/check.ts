import type { RecordingSample, RunReport, Scene } from 'mybirobot-sdk';
import type { Check } from './types.ts';

export interface CheckResult { passed: boolean; message: string }

export interface RunEvidence { scene: Scene; report: RunReport; recording: readonly RecordingSample[]; code: string }

const cm = (meters: number): string => `${Math.round(meters * 100)} cm`;

function evaluate(check: Check, { scene, report, recording, code }: RunEvidence): CheckResult {
  const { x, y } = report.state.position;
  switch (check.kind) {
    case 'finish': return { passed: true, message: 'Chương trình chạy hết mà không có lỗi.' };
    case 'reachGoal': {
      if (!scene.goal) throw new Error('Bài dùng reachGoal nhưng cảnh không có goal.');
      const away = Math.hypot(x - scene.goal.x, y - scene.goal.y);
      return { passed: away <= scene.goal.radius, message: `Robot dừng cách cờ ${cm(away)}, cần dưới ${cm(scene.goal.radius)}.` };
    }
    case 'returnToStart': {
      const away = Math.hypot(x, y);
      const path = recording.reduce((sum, s, i) => (i ? sum + Math.hypot(s.x - recording[i - 1]!.x, s.y - recording[i - 1]!.y) : 0), 0);
      if (path < check.minPath) return { passed: false, message: `Robot mới đi được ${cm(path)}, cần ít nhất ${cm(check.minPath)}.` };
      return { passed: away <= check.within, message: `Robot dừng cách chỗ xuất phát ${cm(away)}, cần dưới ${cm(check.within)}.` };
    }
    case 'liftObject': {
      const height = report.objects[check.object]?.z ?? 0;
      return { passed: height >= check.height, message: `Vật đang ở độ cao ${cm(height)}, cần từ ${cm(check.height)}.` };
    }
    case 'jointsNear': {
      const worst = Math.max(...Object.entries(check.pose).map(([joint, angle]) => Math.abs((report.state.joints[joint] ?? Infinity) - angle)));
      const degrees = (radians: number): string => `${Math.round((radians * 180) / Math.PI)}°`;
      return { passed: worst <= check.tolerance, message: `Khớp lệch nhiều nhất ${degrees(worst)}, cần dưới ${degrees(check.tolerance)}.` };
    }
    case 'useCommands': {
      const missing = check.commands.filter((command) => !code.includes(`.${command}(`));
      return { passed: missing.length === 0, message: missing.length ? `Bài này cần dùng: ${missing.join(', ')}.` : 'Đã dùng đủ các lệnh của bài.' };
    }
  }
}

/** Đạt khi chương trình không lỗi và mọi điều kiện đều đúng. */
export function checkRun(checks: readonly Check[], evidence: RunEvidence): CheckResult {
  if (evidence.report.error) return { passed: false, message: evidence.report.error.message };
  const results = checks.map((check) => evaluate(check, evidence));
  return results.find((r) => !r.passed) ?? results.at(-1) ?? { passed: true, message: 'Hoàn thành!' };
}
