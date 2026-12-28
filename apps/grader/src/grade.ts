/** Chấm một bài nộp bất kỳ. Ném lỗi khi máy chấm hỏng, khi đó bài phải được chấm lại chứ không phải là trượt. */
import { readFileSync } from 'node:fs';
import type { Lab2dLesson, Lab3dLesson, SubmissionPayload } from 'contracts';
import { gradeLab2d } from './lab2d.ts';
import { gradeLab3d } from './lab3d.ts';
import type { Verdict } from './verdict.ts';

function lessonOf(id: string): Lab2dLesson | Lab3dLesson {
  if (!/^[a-z0-9]+(\.[a-z0-9]+)+$/.test(id)) throw new Error('Mã bài không hợp lệ.');
  return JSON.parse(readFileSync(new URL(`../../../content/labs/${id}.json`, import.meta.url), 'utf8')) as Lab2dLesson | Lab3dLesson;
}

export async function gradeSubmission(lessonId: string, payload: SubmissionPayload): Promise<Verdict> {
  const lesson = lessonOf(lessonId);
  if (lesson.kind === 'lab2d' && payload.kind === 'lab2d') return gradeLab2d(lesson, payload);
  if (lesson.kind === 'lab3d' && payload.kind === 'lab3d') return gradeLab3d(lesson, payload);
  return { stars: 0, message: 'Bài nộp không đúng kiểu của bài này.' };
}
