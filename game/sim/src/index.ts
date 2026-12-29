/** Bộ mô phỏng của MyBiRobot Playground. Tách hẳn SDK bài học: không dùng chung mã, mô hình hay policy. */
export type { Ort, Policy } from './brain.ts';
export { Engine, type Player, type ReadAsset } from './engine.ts';
export { ROBOTS, type RobotId, type RobotSpec, type Triple } from './robots.ts';
export { SKILLS, type Skill, type SkillId } from './skills.ts';
export { gapScene, gapCommand, hopCommand, runTrial, type Score, seeded, skateCommand, type Trial, TRIALS } from './trials.ts';
export { gapJump, hop, skate } from './trials.ts';
export { type Ball, type Box, type Scene, type Start, STEP_SECONDS, World } from './world.ts';
