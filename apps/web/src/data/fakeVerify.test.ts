import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { VerifyTask } from 'contracts';
import { gradeFake, type PolicyReport } from './fakeVerify.ts';

const json = <T,>(path: string): T => JSON.parse(readFileSync(new URL(`../../../../${path}`, import.meta.url), 'utf8')) as T;
const { weakest, ...rest } = json<VerifyTask & { weakest: { choice: number } }>('content/labs/thpt.c5.b2.json');
const file = { task: { ...rest, weakest: { question: weakest.question, options: weakest.options } }, report: json<PolicyReport>('policies/walk-default/verify.json') };
const RIGHT = { friction: 0.1, delayMs: 30, kpScale: 0.6, extraMass: 8 }, wrong = (weakest.choice + 1) % 3;

test('bản dùng thử suy ra đúng đáp án thật mà không cần mang theo nó, và chấm như máy chủ', () => {
  const graded = (choice: number, thresholds: Record<string, number | null>, note = '') => { const { stars, status, verify } = gradeFake(file, { kind: 'verify', weakest: choice, thresholds, note }); return [stars, status, verify!.thresholds, verify!.note]; };
  assert.deepEqual(graded(weakest.choice, RIGHT), [2, 'verified', 4, 'none']);
  assert.deepEqual(graded(weakest.choice, RIGHT, 'Có số.'), [2, 'needs_teacher', 4, 'waiting']);
  assert.deepEqual(graded(weakest.choice, { ...RIGHT, delayMs: null }, 'Có số.'), [1, 'verified', 3, 'held']);
  assert.deepEqual(graded(wrong, RIGHT, 'Có số.'), [0, 'verified', 4, 'held']);
});
