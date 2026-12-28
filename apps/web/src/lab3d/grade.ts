/** Chấm sao bài 3D bằng trạng thái đo trong mô phỏng. Hàm thuần: ai chạy robot thì đưa bằng chứng vào, nên web và máy chấm dùng chung được. */
import type { Lab3dLesson, Lab3dRule } from 'contracts';
import { type Check, checkRun, type FaultControl, type RunEvidence } from 'lessons';
import type { Scene } from 'mybirobot-sdk';
import { starsFrom } from 'scoring';

export interface Evidence extends RunEvidence { /** Số khối đã dùng, null với bài viết code. */ blocks: number | null }
/** Chạy lại đúng chương trình đó trong cảnh khác, cùng seed. */
export type Rerun = (scene: Scene) => Promise<Evidence>;

export interface CheckLine {
  rule: Lab3dRule;
  passed: boolean;
  /** Số đo để hiện: mét, số khối, hoặc số lần đạt. null là chưa thử vì điều kiện trước chưa đạt. */
  measured: number | null;
  /** Câu của lần thử hỏng đầu tiên. */
  message: string | null;
}
export interface Graded { stars: number; lines: CheckLine[]; /** Câu của điều kiện sao 1, lấy từ SDK. */ message: string }

/** Khoảng cách tới cờ lúc dừng, mét. */
export function distanceToGoal({ scene, report }: Pick<Evidence, 'scene' | 'report'>): number | null {
  return scene.goal ? Math.hypot(report.state.position.x - scene.goal.x, report.state.position.y - scene.goal.y) : null;
}

/** Những cảnh phải chạy thêm cho một điều kiện. */
export function extraScenes(rule: Lab3dRule, scene: Scene): Scene[] {
  if (rule.rule === 'passesWithGoals') return rule.goals.map((goal) => ({ ...scene, goal }));
  if (rule.rule === 'passesWithFaults') return [{ ...scene, faults: { ...scene.faults, ...rule.faults } }];
  return [];
}

export type FaultValues = Partial<Record<FaultControl['fault'], number>>;
/** Những thanh trượt đang khác mức bình thường trong một cảnh. */
export const changedFaults = (controls: readonly FaultControl[], { faults }: Scene): { control: FaultControl; value: number }[] =>
  controls.flatMap((control) => { const value = faults?.[control.fault] ?? control.value; return value === control.value ? [] : [{ control, value }]; });
/** Cảnh sau khi học sinh kéo thanh trượt. Mọi thanh ở mức bình thường thì trả lại chính cảnh gốc. */
export function sceneWithFaults(scene: Scene, controls: readonly FaultControl[], values: FaultValues): Scene {
  const tried = { ...scene, faults: { ...scene.faults, ...values } };
  return changedFaults(controls, tried).length ? tried : scene;
}

export async function gradeRun(stars: Lab3dLesson['stars'], checks: readonly Check[], first: Evidence, rerun: Rerun, onTrial: (done: number, all: number) => void = () => undefined): Promise<Graded> {
  const main = checkRun(checks, first), all = stars.flat().reduce((sum, rule) => sum + extraScenes(rule, first.scene).length, 0);
  let trials = 0;

  const examine = async (rule: Lab3dRule): Promise<CheckLine> => {
    switch (rule.rule) {
      case 'sdkChecks': return { rule, passed: main.passed, measured: distanceToGoal(first), message: main.passed ? null : main.message };
      case 'goalWithin': { const away = distanceToGoal(first)!; return { rule, passed: away <= rule.meters, measured: away, message: null }; }
      case 'maxBlocks': return { rule, passed: first.blocks !== null && first.blocks <= rule.blocks, measured: first.blocks, message: null };
      default: {
        let passed = 0, message: string | null = null;
        const scenes = extraScenes(rule, first.scene);
        for (const scene of scenes) {
          onTrial(++trials, all);
          const result = checkRun(checks, await rerun(scene));
          if (result.passed) passed++; else message ??= result.message;
        }
        return { rule, passed: passed === scenes.length, measured: passed, message };
      }
    }
  };

  // Sao cộng dồn: hỏng ở nhóm nào thì các nhóm sau không cần thử.
  const lines: CheckLine[] = [], groups: boolean[] = [];
  for (const group of stars) {
    const reached = groups.every(Boolean), start = lines.length;
    for (const rule of group) lines.push(reached ? await examine(rule) : { rule, passed: false, measured: null, message: null });
    groups.push(reached && lines.slice(start).every(({ passed }) => passed));
  }
  return { stars: starsFrom(groups), lines, message: main.message };
}
