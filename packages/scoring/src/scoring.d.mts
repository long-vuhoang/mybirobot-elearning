export const REVIEW_WEIGHT: number;
export const PRACTICE_WEIGHT: number;
export const REVIEW_QUESTIONS: number;
export const STARS_PER_LAB: number;
export function levelOfGrade(grade: number): 'lop5' | 'thcs' | 'thpt';
export function chapterScore(chapter: { correct: number | null; questions: number; stars: number; maxStars: number }): number | null;
export function scoreLabel(level: 'lop5' | 'thcs' | 'thpt', score: number | null): string;
export function starsFrom(passes: boolean[]): number;
export const GUESS_XP: number;
export const CHOICE_XP: number;
export const DRAG_XP: number;
export const STAR_XP: number;
interface ScoredStep { id: string; guess?: boolean; bonus?: boolean; answer: { choice: number } | { min: number; max: number } }
interface ScoredAttempt { stepId: string; answer?: number | null; correct: boolean; usedHint: boolean }
export function attemptXps(steps: readonly ScoredStep[], attempts: readonly ScoredAttempt[]): number[];
export function stepXps(steps: readonly ScoredStep[], attempts: readonly ScoredAttempt[]): Record<string, number>;
export const PASS_PERCENT: number;
export function stepsToRedo(lesson: { steps: readonly ScoredStep[]; passPercent?: number }, attempts: readonly ScoredAttempt[]): string[];
export function starXp(before: number, after: number): number;
