/** Schema kiểm tra lúc chạy, khớp từng kiểu trong types.ts. Lệch nhau thì `npm run typecheck` báo lỗi ở khối cuối tệp. */
import { z } from 'zod';
import type * as T from './types.ts';

const id = z.string().min(1);
const text = z.string();
const count = z.number().int().min(0);
const starRules = <R extends z.ZodType>(rule: R) => z.tuple([z.array(rule), z.array(rule), z.array(rule)]);

// ───────────── Cấp học và bài học ─────────────
export const levelSchema = z.enum(['lop5', 'thcs', 'thpt']);
export const lessonKindSchema = z.enum(['theory', 'lab2d', 'lab3d', 'verify', 'review']);
export const lessonRefSchema = z.strictObject({
  id, title: text, kind: lessonKindSchema, picture: text, ask: text.optional(),
  sdkLesson: text.optional(), sdkReady: z.boolean().optional(), status: z.enum(['ready', 'needs-content']),
  purpose: z.string().min(1), outcome: z.string().min(1), demo: text.optional(),
});
export const chapterSchema = z.strictObject({ id, title: text, about: text, picture: text, lessons: z.array(lessonRefSchema) });
export const courseSchema = z.strictObject({ level: levelSchema, title: text, about: text, picture: text, chapters: z.array(chapterSchema) });
export const sourceSchema = z.strictObject({ title: text, url: text });
const lessonBase = { id, title: text, sources: z.array(sourceSchema) };

// ───────────── Bài lý thuyết ─────────────
export const quantitySchema = z.enum(['force', 'distance', 'torque']);
const showSchema = z.enum(['numbers', 'words']);
const n = z.number();
export const widgetSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('none') }),
  z.strictObject({ type: z.literal('image'), src: text, alt: text }),
  z.strictObject({ type: z.literal('armCompare'), distancesCm: z.tuple([z.number(), z.number()]) }),
  z.strictObject({
    type: z.literal('armSlider'), massKg: z.number(), fromCm: z.number(), minCm: z.number(), maxCm: z.number(),
    stepCm: z.number(), limitNm: z.number(), show: z.enum(['numbers', 'words']),
  }),
  z.strictObject({ type: z.literal('armAngle'), massKg: z.number(), lengthM: z.number(), fromDeg: z.number(), stepDeg: z.number() }),
  z.strictObject({ type: z.literal('formula'), terms: z.array(z.strictObject({ symbol: text, meaning: text.optional(), quantity: quantitySchema.optional() })) }),
  z.strictObject({ type: z.literal('robotJoint'), robot: z.enum(['biped', 'arms']), marks: z.array(z.strictObject({ x: z.number(), y: z.number() })) }),
  z.strictObject({ type: z.literal('seesaw'), leftKg: n, leftCm: n, rightKg: n, fromCm: n, minCm: n, maxCm: n, stepCm: n, show: showSchema }),
  z.strictObject({ type: z.literal('gears'), driverTeeth: n, fromTeeth: n, minTeeth: n, maxTeeth: n, stepTeeth: n, motorNm: n, motorRpm: n, show: showSchema }),
  z.strictObject({ type: z.literal('spring'), adjust: z.enum(['kp', 'kd']), fixed: n, targetDeg: n, loadNm: n, from: n, min: n, max: n, step: n }),
  z.strictObject({ type: z.literal('lean'), footCm: n, heightCm: n, fromCm: n, minCm: n, maxCm: n, stepCm: n, show: showSchema }),
  z.strictObject({ type: z.literal('joint'), part: z.enum(['hip', 'knee', 'elbow']), fromDeg: n, minDeg: n, maxDeg: n, stepDeg: n, ghostDeg: n.optional(), show: showSchema }),
  z.strictObject({
    type: z.literal('score'), terms: z.array(z.strictObject({ label: text, weight: n, penalty: z.boolean().optional() })),
    rows: z.array(z.strictObject({ label: text, values: z.array(n) })), adjust: count, from: n, min: n, max: n, step: n,
  }),
  z.strictObject({ type: z.literal('qline'), cells: count, alpha: n, gamma: n, maxRuns: count, show: showSchema }),
  z.strictObject({ type: z.literal('route'), goal: z.strictObject({ x: n, y: n }), programs: z.array(z.array(z.enum(['start', 'forward', 'left', 'right']))) }),
  z.strictObject({
    type: z.literal('relation'), input: z.strictObject({ label: text, unit: text, from: n, min: n, max: n, step: n }),
    output: z.strictObject({ label: text, unit: text, factor: n, power: n, base: n.optional(), digits: count }),
    limit: z.strictObject({ value: n, label: text }).optional(),
  }),
]);
export const stepSchema = z.strictObject({
  id, title: text, guess: z.boolean().optional(), bonus: z.boolean().optional(), widget: widgetSchema, options: z.array(text).optional(),
  answer: z.union([z.strictObject({ choice: count }), z.strictObject({ min: z.number(), max: z.number() })]),
  feedback: z.strictObject({ correct: text, wrong: text, tooLow: text.optional(), tooHigh: text.optional() }),
});
export const theoryLessonSchema = z.strictObject({ ...lessonBase, kind: z.literal('theory'), steps: z.array(stepSchema), passPercent: z.number().int().min(1).max(100).optional() });

// ───────────── Bài thực hành ─────────────
const weightsSchema = z.strictObject({ up: z.number().min(0).max(1), spin: z.number().min(-1).max(1), force: z.number().min(0).max(1) });
export const networkSettingsSchema = z.strictObject({ hidden: z.literal([4, 8, 16, 32, 48, 64]), learningRate: z.literal([0.0001, 0.001, 0.0025, 0.005, 0.05]), games: z.literal([30, 50, 60, 100, 150, 200, 300, 400]) });
export const labHintsSchema = z.tuple([text, text]);
export const lab2dRuleSchema = z.discriminatedUnion('rule', [
  z.strictObject({ rule: z.literal('winsAtLeast'), wins: count }),
  z.strictObject({ rule: z.literal('meanTorqueAtMost'), nm: z.number() }),
  z.strictObject({ rule: z.literal('meanStepsAtLeast'), steps: count, everySeed: z.boolean().optional() }),
]);
export const lab2dLessonSchema = z.strictObject({
  ...lessonBase, kind: z.literal('lab2d'), env: z.enum(['pendulum', 'cartpole']), mode: z.enum(['cards', 'sliders', 'code', 'manual', 'pd']),
  task: text, hints: labHintsSchema, seeds: z.array(z.number().int()),
  start: z.strictObject({ card: text.optional(), weights: weightsSchema.optional(), code: text.optional(), network: networkSettingsSchema.optional() }),
  stars: starRules(lab2dRuleSchema),
});
export const lab3dRuleSchema = z.discriminatedUnion('rule', [
  z.strictObject({ rule: z.literal('sdkChecks') }),
  z.strictObject({ rule: z.literal('goalWithin'), meters: z.number() }),
  z.strictObject({ rule: z.literal('maxBlocks'), blocks: count }),
  z.strictObject({ rule: z.literal('passesWithGoals'), goals: z.array(z.strictObject({ x: z.number(), y: z.number(), radius: z.number() })) }),
  z.strictObject({
    rule: z.literal('passesWithFaults'),
    faults: z.partialRecord(z.enum(['delayMs', 'kpScale', 'torqueScale', 'extraMass', 'friction', 'sensorNoise']), z.number()),
  }),
]);
export const lab3dLessonSchema = z.strictObject({ ...lessonBase, kind: z.literal('lab3d'), sdkLesson: id, task: text, hints: labHintsSchema, stars: starRules(lab3dRuleSchema) });
export const verifyRuleSchema = z.discriminatedUnion('rule', [
  z.strictObject({ rule: z.literal('weakestFound') }),
  z.strictObject({ rule: z.literal('allThresholdsFound') }),
  z.strictObject({ rule: z.literal('teacherAccepted') }),
]);
export const verifyLessonSchema = z.strictObject({
  ...lessonBase, kind: z.literal('verify'), policyId: id, task: text, hints: labHintsSchema,
  weakest: z.strictObject({ question: text, options: z.array(text), choice: count, correct: text, wrong: text }),
  stars: starRules(verifyRuleSchema),
});
export const verifyTaskSchema = z.strictObject({ ...verifyLessonSchema.shape, weakest: verifyLessonSchema.shape.weakest.pick({ question: true, options: true }) });

// ───────────── Ôn chương ─────────────
export const reviewLessonSchema = z.strictObject({ ...lessonBase, kind: z.literal('review'), bank: z.array(z.strictObject({ ...stepSchema.shape, lessonId: id })) });
export const reviewQuestionSchema = stepSchema.pick({ id: true, title: true, widget: true, options: true });
export const reviewAnswerSchema = z.strictObject({ questionId: id, answer: z.number(), correct: z.boolean(), explanation: text });
export const reviewSchema = z.strictObject({ id, chapterId: id, questions: z.array(reviewQuestionSchema), answered: z.array(reviewAnswerSchema) });
export const lessonSchema = z.discriminatedUnion('kind', [theoryLessonSchema, lab2dLessonSchema, lab3dLessonSchema, verifyLessonSchema, reviewLessonSchema]);

// ───────────── Gói policy ─────────────
export const policyPackSchema = z.strictObject({
  id, title: text, robot: z.enum(['biped', 'arms']), version: text, providedBy: text,
  files: z.strictObject({ config: text, actor: text, encoder: text }).nullable(), verify: text,
});
export const policyVerifySchema = z.strictObject({
  policyId: id, seeds: count, program: text, replayHz: z.number(),
  axes: z.array(z.strictObject({
    fault: text, label: text, unit: text,
    cells: z.array(z.strictObject({ level: z.number(), survived: count, replay: z.strictObject({ file: text, fellAt: z.number().nullable() }).nullable() })),
  })),
});

// ───────────── API ─────────────
export const roleSchema = z.enum(['student', 'teacher', 'school_admin']);
export const settingsSchema = z.strictObject({ theme: z.enum(['dark', 'light']), textSize: z.enum(['normal', 'large']), motion: z.enum(['full', 'reduced']), sound: z.enum(['on', 'off']) });
export const introSchema = z.enum(['welcome', 'tour', 'build', 'playground']);
export const meSchema = z.strictObject({
  id, displayName: text, username: text, role: roleSchema, school: z.strictObject({ code: text, name: text }),
  class: z.strictObject({ id, name: text, grade: count, level: levelSchema }).nullable(), settings: settingsSchema, mustChangePassword: z.boolean(), seen: z.array(introSchema),
});
// ───────────── Robot của em ─────────────
/** Đủ cho một robot vẽ kín, mà cả bộ vẫn dưới 150 KB. Web chặn trước, máy chủ kiểm lại. */
export const ROBOT_LIMITS = { stickers: 60, strokes: 400, points: 4000 } as const;
export const POINT_NUMBERS = 6;
const label = z.string().regex(/^[a-z][a-z0-9_]{0,31}$/), paintColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/), near = z.number().min(-3).max(3), triple = z.tuple([near, near, near]);
export const robotNameSchema = z.enum(['biped', 'arms']);
export const robotStickerSchema = z.strictObject({ kind: label, part: label, at: triple, normal: triple, size: z.number().min(0.01).max(0.3), spin: z.number().min(-7).max(7) });
export const robotStrokeSchema = z.strictObject({ part: label, color: paintColor.nullable(), size: z.number().min(0.001).max(0.1), path: z.array(z.number().int().min(-30_000).max(30_000)).min(POINT_NUMBERS).refine((path) => path.length % POINT_NUMBERS === 0) });
const few = (value: z.ZodType<string>) => z.record(label, value).refine((all) => Object.keys(all).length <= 40);
export const robotLookSchema = z.strictObject({
  colors: few(paintColor), wear: few(label), stickers: z.array(robotStickerSchema).max(ROBOT_LIMITS.stickers),
  strokes: z.array(robotStrokeSchema).max(ROBOT_LIMITS.strokes).refine((all) => all.reduce((sum, { path }) => sum + path.length, 0) <= ROBOT_LIMITS.points * POINT_NUMBERS),
});
export const robotLooksSchema = z.strictObject({ biped: robotLookSchema.nullable(), arms: robotLookSchema.nullable() });

export const lessonStatusSchema = z.enum(['locked', 'current', 'done']);
const starCount = z.number().int().min(0).max(3);
export const progressSchema = z.strictObject({
  level: levelSchema, contentVersion: text,
  next: z.strictObject({ lessonId: id, stepIndex: count, steps: count, skipped: z.array(id) }).nullable(),
  lessons: z.record(z.string(), z.strictObject({ status: lessonStatusSchema, stars: starCount.nullable() })),
  streak: z.strictObject({ days: count, today: z.boolean(), week: z.array(z.boolean()) }),
  xp: count,
  chapters: z.record(z.string(), z.strictObject({ correct: count.nullable(), questions: count, stars: count, maxStars: count, score: z.number().nullable(), label: text, provisional: z.boolean().optional() })),
  survey: id.nullable(),
});
export const reviewFinishSchema = z.strictObject({ correct: count.nullable(), weakLessons: z.array(id), progress: progressSchema });
export const stepAttemptSchema = z.strictObject({ stepId: id, answer: z.number().nullable(), correct: z.boolean(), usedHint: z.boolean(), at: text });
export const xpGainSchema = z.strictObject({ worth: count, gained: count, xp: count });
export const lessonFinishSchema = z.strictObject({ redo: z.array(id), progress: progressSchema });
export const rankRowSchema = z.strictObject({ rank: z.number().int().min(1).nullable(), name: z.string().min(1), xp: count, me: z.boolean() });
export const classRankSchema = z.strictObject({ week: z.iso.date(), rows: z.array(rankRowSchema) });
export const submissionPayloadSchema = z.union([
  z.strictObject({ kind: z.literal('lab2d'), mode: z.literal('cards'), card: text }),
  z.strictObject({ kind: z.literal('lab2d'), mode: z.literal('sliders'), weights: weightsSchema }),
  z.strictObject({ kind: z.literal('lab2d'), mode: z.literal('code'), code: text, network: networkSettingsSchema.optional() }),
  z.strictObject({ kind: z.literal('lab3d'), mode: z.literal('blocks'), workspace: z.unknown() }),
  z.strictObject({ kind: z.literal('lab3d'), mode: z.literal('code'), code: text }),
  z.strictObject({ kind: z.literal('verify'), weakest: count, thresholds: z.record(z.string(), z.number().nullable()), note: text }),
]);
export const feedbackSchema = z.strictObject({
  kind: z.enum(['bug', 'content', 'experience']), role: z.enum(['student', 'teacher', 'tester']), text: z.string().trim().min(1).max(2000),
  screen: z.string().min(1).max(200), detail: z.string().max(200).optional(), address: z.string().max(200), device: z.string().max(300),
});
export const verifyResultSchema = z.strictObject({ weakest: z.boolean(), thresholds: count, of: count, note: z.enum(['none', 'held', 'waiting', 'accepted', 'declined']) });
export const submissionStatusSchema = z.enum(['provisional', 'verified', 'needs_teacher', 'failed']);
export const submissionSchema = z.strictObject({ id, lessonId: id, status: submissionStatusSchema, stars: starCount, gained: count, message: text, createdAt: text, verify: verifyResultSchema.optional() });
export const apiErrorSchema = z.strictObject({
  error: z.strictObject({ code: z.enum(['UNAUTHENTICATED', 'FORBIDDEN', 'NOT_FOUND', 'INVALID', 'LOCKED', 'RATE_LIMITED', 'INTERNAL']), message: text }),
});

// ───────────── Quản trị trường ─────────────
/** Băm 500 mật khẩu vẫn kịp trong thời gian web chờ. Web chặn trước để nói rõ, máy chủ kiểm lại. cell: số chữ dài nhất của một ô. */
export const ROSTER_LIMITS = { rows: 500, cell: 200 } as const;
const cell = z.string().max(ROSTER_LIMITS.cell), filled = cell.trim().min(1), line = z.number().int().min(1);
export const schoolYearSchema = z.string().regex(/^\d{4}-\d{4}$/).refine((year) => Number(year.slice(5)) === Number(year.slice(0, 4)) + 1);
export const rosterRowSchema = z.strictObject({ line, displayName: cell, grade: cell, className: cell });
export const rosterImportSchema = z.strictObject({ schoolYear: schoolYearSchema, save: z.boolean(), confirmed: z.boolean(), rows: z.array(rosterRowSchema).min(1).max(ROSTER_LIMITS.rows) });
export const rosterProblemSchema = z.strictObject({ line, column: z.enum(['displayName', 'grade', 'className']).nullable(), message: z.string().min(1) });
export const rosterWarningSchema = z.strictObject({ line: line.nullable(), message: z.string().min(1) });
export const rosterClassSchema = z.strictObject({ name: id, grade: count, added: count, kept: count });
export const accountSlipSchema = z.strictObject({ studentId: id, displayName: id, className: id, username: id, password: id });
export const rosterReplySchema = z.strictObject({ problems: z.array(rosterProblemSchema), warnings: z.array(rosterWarningSchema), classes: z.array(rosterClassSchema), slips: z.array(accountSlipSchema) });
export const schoolClassSchema = z.strictObject({ id, name: text, grade: count, schoolYear: schoolYearSchema, students: count, onFirstPassword: count, surveyOpen: z.boolean() });
export const schoolStudentSchema = z.strictObject({ id, displayName: text, username: text, class: z.strictObject({ id, name: text }), onFirstPassword: z.boolean(), locked: z.boolean() });
export const newStudentSchema = z.strictObject({ displayName: filled, classId: id });
export const studentChangeSchema = z.strictObject({ displayName: filled.optional(), classId: id.optional(), locked: z.boolean().optional() }).refine((change) => Object.values(change).some((value) => value !== undefined));
export const schoolOverviewSchema = z.strictObject({ classes: count, students: count, signedIn: count, activeThisWeek: count });
export const auditActionSchema = z.enum(['roster', 'add', 'rename', 'move', 'lock', 'unlock', 'reset_password', 'reissue', 'delete', 'survey_open', 'survey_close', 'poll_add', 'poll_edit', 'poll_open', 'poll_close', 'poll_delete']);
export const auditEntrySchema = z.strictObject({ id, at: text, actor: text.nullable(), action: auditActionSchema, student: text.nullable(), count: count.nullable(), className: text.nullable(), poll: text.nullable() });
export const opinionSchema = z.strictObject({ fit: z.enum(['too_easy', 'right', 'hard', 'too_hard']), liking: z.enum(['love', 'like', 'neutral', 'dislike']), more: z.enum(['yes', 'maybe', 'no']), helps: z.enum(['a_lot', 'a_little', 'not_yet', 'not_taught']) });
export const opinionReplySchema = z.strictObject({ opinion: opinionSchema.nullable() });
const pollFields = { title: z.string().max(500), picture: z.enum(['kitten', 'robot', 'none', 'own']), questions: z.array(z.strictObject({ id: text, ask: z.string().max(2000), kind: z.enum(['yes_no', 'one', 'many']), options: z.array(z.string().max(500)).max(50), other: z.boolean() })).max(50) };
const share = z.number().int().min(0).max(100).nullable(), tally = <K extends string>(...keys: [K, ...K[]]) => z.record(z.enum(keys), count);
const watchSchema = z.union([z.strictObject({ why: z.literal('idle'), days: count }), z.strictObject({ why: z.literal('hard'), percent: count, chapter: count }), z.strictObject({ why: z.literal('stuck'), lesson: text, tries: count })]);
const pupilFields = { id, displayName: text, signedIn: z.boolean(), chapter: count.nullable(), done: count, first: share, mark: text.nullable(), daysAgo: count.nullable(), watch: watchSchema.nullable() };
export const classLearningSchema = z.strictObject({ lessons: count, pupils: z.array(z.strictObject(pupilFields)) });
export const studentLearningSchema = z.strictObject({ ...pupilFields, class: z.strictObject({ id, name: text }), lessons: count, stars: count, maxStars: count, hints: count, chapters: z.array(z.strictObject({ id, title: text, done: count, of: count, first: share, stars: count, maxStars: count, mark: text.nullable() })), again: z.array(z.strictObject({ lesson: text, chapter: count, wrong: count, of: count, hints: count })) });
export const effectSchema = z.strictObject({ students: count, signedIn: count, first: share, weeks: z.array(z.strictObject({ from: z.iso.date(), students: count })), chapters: z.array(z.strictObject({ id, title: text, finished: count, first: share, mark: text.nullable() })), hard: z.array(z.strictObject({ ask: text, lesson: text, chapter: count, wrong: count, of: count })), rooms: z.array(z.strictObject({ id, name: text, students: count, signedIn: count, first: share, watch: count })) });
export const opinionResultSchema = z.strictObject({ chapterId: id, title: text, votes: count, counts: z.strictObject({ fit: tally('too_easy', 'right', 'hard', 'too_hard'), liking: tally('love', 'like', 'neutral', 'dislike'), more: tally('yes', 'maybe', 'no'), helps: tally('a_lot', 'a_little', 'not_yet', 'not_taught') }).nullable(), leftOut: z.array(text) });
export const pollResultSchema = z.strictObject({ votes: count, questions: z.array(z.strictObject({ id, picks: z.array(count), other: count })).nullable(), others: z.array(z.strictObject({ id, questionId: id, text })), leftOut: z.array(text) });
/** Chỉ xét khuôn. Đủ câu, đủ đáp án chưa thì pollFault xét, để báo được đúng chỗ. */
export const pollDraftSchema = z.strictObject(pollFields);
export const pollAskSchema = z.strictObject({ ...pollFields, id });
export const pollSchema = z.strictObject({ ...pollFields, id, answered: count, classes: z.array(z.strictObject({ id, open: z.boolean(), answered: count })) });
export const pollReplySchema = z.strictObject({ answers: z.array(z.strictObject({ questionId: id, picks: z.array(count).max(50), other: z.string().max(1000).nullable() })).max(50).nullable() });
export const surveySwitchSchema = z.union([z.strictObject({ open: z.literal(true), supervised: z.literal(true), parentsTold: z.literal(true) }), z.strictObject({ open: z.literal(false) })]);

// ───────────── Schema và kiểu phải khớp cả hai chiều ─────────────
type Same<S extends z.ZodType, U> = [z.output<S>] extends [U] ? ([U] extends [z.output<S>] ? true : never) : never;
const same = <S extends z.ZodType, U>(_: Same<S, U>): void => undefined;
same<typeof courseSchema, T.Course>(true);
same<typeof widgetSchema, T.Widget>(true);
same<typeof stepSchema, T.Step>(true);
same<typeof lessonSchema, T.Lesson>(true);
same<typeof verifyTaskSchema, T.VerifyTask>(true);
same<typeof verifyResultSchema, T.VerifyResult>(true);
same<typeof reviewQuestionSchema, T.ReviewQuestion>(true);
same<typeof reviewAnswerSchema, T.ReviewAnswer>(true);
same<typeof reviewSchema, T.Review>(true);
same<typeof reviewFinishSchema, T.ReviewFinish>(true);
same<typeof policyPackSchema, T.PolicyPack>(true);
same<typeof policyVerifySchema, T.PolicyVerify>(true);
same<typeof feedbackSchema, T.Feedback>(true);
same<typeof roleSchema, T.Role>(true);
same<typeof introSchema, T.Intro>(true);
same<typeof robotNameSchema, T.RobotName>(true);
same<typeof robotLookSchema, T.RobotLook>(true);
same<typeof robotLooksSchema, T.RobotLooks>(true);
same<typeof meSchema, T.Me>(true);
same<typeof progressSchema, T.Progress>(true);
same<typeof stepAttemptSchema, T.StepAttempt>(true);
same<typeof xpGainSchema, T.XpGain>(true);
same<typeof lessonFinishSchema, T.LessonFinish>(true);
same<typeof classRankSchema, T.ClassRank>(true);
same<typeof submissionPayloadSchema, T.SubmissionPayload>(true);
same<typeof submissionSchema, T.Submission>(true);
same<typeof apiErrorSchema, T.ApiError>(true);
same<typeof rosterImportSchema, T.RosterImport>(true);
same<typeof rosterReplySchema, T.RosterReply>(true);
same<typeof schoolClassSchema, T.SchoolClass>(true);
same<typeof schoolStudentSchema, T.SchoolStudent>(true);
same<typeof newStudentSchema, T.NewStudent>(true);
same<typeof studentChangeSchema, T.StudentChange>(true);
same<typeof schoolOverviewSchema, T.SchoolOverview>(true);
same<typeof auditEntrySchema, T.AuditEntry>(true);
same<typeof opinionReplySchema, T.OpinionReply>(true);
same<typeof surveySwitchSchema, T.SurveySwitch>(true);
same<typeof pollDraftSchema, T.PollDraft>(true);
same<typeof pollAskSchema, T.PollAsk>(true);
same<typeof pollSchema, T.Poll>(true);
same<typeof pollReplySchema, T.PollReply>(true);
same<typeof classLearningSchema, T.ClassLearning>(true);
same<typeof studentLearningSchema, T.StudentLearning>(true);
same<typeof effectSchema, T.Effect>(true);
same<typeof opinionResultSchema, T.OpinionResult>(true);
same<typeof pollResultSchema, T.PollResult>(true);
