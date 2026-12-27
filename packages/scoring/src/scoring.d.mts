export const REVIEW_WEIGHT: number;
export const PRACTICE_WEIGHT: number;
export const REVIEW_QUESTIONS: number;
export const STARS_PER_LAB: number;
export function levelOfGrade(grade: number): 'lop5' | 'thcs' | 'thpt';
export function chapterScore(chapter: { correct: number | null; questions: number; stars: number; maxStars: number }): number | null;
export function scoreLabel(level: 'lop5' | 'thcs' | 'thpt', score: number | null): string;
export function starsFrom(passes: boolean[]): number;
