/**
 * Hợp đồng dữ liệu của MyBiRobot Học. Đây là nguồn sự thật cho web, API, máy chấm và người soạn bài.
 * Khi dựng: chép vào packages/contracts, viết schema kiểm tra lúc chạy (ví dụ Zod) khớp từng kiểu dưới đây.
 */

// ───────────── Cấp học và bài học ─────────────
export type Level = 'lop5' | 'thcs' | 'thpt';
export type LessonKind = 'theory' | 'lab2d' | 'lab3d' | 'verify' | 'review';

/** content/<level>/course.json */
export interface Course { level: Level; title: string; about: string; picture: string; chapters: Chapter[] }
export interface Chapter { id: string; title: string; about: string; picture: string; lessons: LessonRef[] }
/** Thứ tự trong mảng là thứ tự học. Bài cuối của mỗi chương luôn là review. */
export interface LessonRef { id: string; title: string; kind: LessonKind; picture: string; ask?: string; sdkLesson?: string; sdkReady?: boolean; status: 'ready' | 'needs-content' }

export type Lesson = TheoryLesson | Lab2dLesson | Lab3dLesson | VerifyLesson | ReviewLesson;
interface LessonBase { id: string; title: string; sources: Source[] }
export interface Source { title: string; url: string }

// ───────────── Bài lý thuyết ─────────────
export interface TheoryLesson extends LessonBase { kind: 'theory'; steps: Step[] }
export interface Step {
  id: string;
  /** Câu hỏi hoặc việc cần làm. Tối đa 2 dòng ở khổ 728 px. */
  title: string;
  /** true: câu đoán mở bài, trả lời sai vẫn đi tiếp. */
  guess?: boolean;
  widget: Widget;
  /** Có khi học sinh trả lời bằng cách chọn. */
  options?: string[];
  answer: { choice: number } | { min: number; max: number };
  feedback: { correct: string; wrong: string; tooLow?: string; tooHigh?: string };
}
/** Danh mục hình tương tác. Người soạn chỉ chọn và điền tham số; thêm loại mới là việc của lập trình viên. */
export type Widget =
  | { type: 'none' }
  | { type: 'image'; src: string; alt: string }
  | { type: 'armCompare'; distancesCm: [number, number] }
  | { type: 'armSlider'; massKg: number; fromCm: number; minCm: number; maxCm: number; stepCm: number; limitNm: number; show: 'numbers' | 'words' }
  | { type: 'armAngle'; massKg: number; lengthM: number; fromDeg: number; stepDeg: number }
  | { type: 'formula'; terms: { symbol: string; meaning?: string; quantity?: Quantity }[] }
  | { type: 'robotJoint'; robot: 'biped' | 'arms'; marks: { x: number; y: number }[] };
/** Mỗi đại lượng có một màu cố định trong toàn bộ web. */
export type Quantity = 'force' | 'distance' | 'torque';

// ───────────── Bài thực hành ─────────────
/** Ba nhóm điều kiện cho sao 1, 2, 3. Cộng dồn: sao 3 cần đạt cả ba nhóm. */
export type StarRules<R> = [R[], R[], R[]];

export interface Lab2dLesson extends LessonBase {
  kind: 'lab2d'; env: 'pendulum' | 'cartpole'; mode: 'cards' | 'sliders' | 'code' | 'manual' | 'pd';
  task: string; seeds: number[];
  start: { card?: string; weights?: { up: number; spin: number; force: number }; code?: string };
  stars: StarRules<Lab2dRule>;
}
export type Lab2dRule = { rule: 'winsAtLeast'; wins: number } | { rule: 'meanTorqueAtMost'; nm: number };

export interface Lab3dLesson extends LessonBase {
  kind: 'lab3d';
  /** Mã bài trong packages/lessons của SDK. Cảnh, khối, code cho sẵn và checks đọc từ đó, không chép lại. */
  sdkLesson: string;
  task: string;
  stars: StarRules<Lab3dRule>;
}
export type Lab3dRule =
  | { rule: 'sdkChecks' }
  | { rule: 'goalWithin'; meters: number }
  | { rule: 'maxBlocks'; blocks: number }
  | { rule: 'passesWithGoals'; goals: { x: number; y: number; radius: number }[] }
  | { rule: 'passesWithFaults'; faults: Partial<Record<'delayMs' | 'kpScale' | 'torqueScale' | 'extraMass' | 'friction' | 'sensorNoise', number>> };

export interface VerifyLesson extends LessonBase {
  kind: 'verify'; policyId: string; task: string;
  weakest: { question: string; options: string[]; choice: number; correct: string; wrong: string };
  stars: StarRules<VerifyRule>;
}
export type VerifyRule = { rule: 'weakestFound' } | { rule: 'allThresholdsFound' } | { rule: 'teacherAccepted' };

// ───────────── Ôn chương ─────────────
/** Ngân hàng câu hỏi chỉ nằm ở máy chủ. Trình duyệt nhận ReviewQuestion, không nhận đáp án. */
export interface ReviewLesson extends LessonBase { kind: 'review'; bank: (Step & { lessonId: string })[] }
export type ReviewQuestion = Pick<Step, 'id' | 'title' | 'widget' | 'options'>;

// ───────────── Gói policy do dự án cung cấp ─────────────
/** policies/<id>/policy.json. Học sinh không nộp, không sửa, không tải policy lên. */
export interface PolicyPack {
  id: string; title: string; robot: 'biped' | 'arms'; version: string; providedBy: string;
  /** null: policy đang nằm sẵn trong SDK. */
  files: { config: string; actor: string; encoder: string } | null;
  /** Tạo bằng reference/sdk/verify-policy.ts, không tính trên máy học sinh. */
  verify: string;
}
export interface PolicyVerify {
  policyId: string; seeds: number; program: string; replayHz: number;
  axes: { fault: string; label: string; unit: string; cells: { level: number; survived: number; replay: { file: string; fellAt: number | null } | null }[] }[];
}

// ───────────── API ─────────────
export type Role = 'student' | 'teacher' | 'school_admin';
export interface Me { id: string; displayName: string; username: string; role: Role; school: { code: string; name: string }; class: { id: string; name: string; grade: number; level: Level } | null; settings: Settings }
export interface Settings { theme: 'dark' | 'light'; textSize: 'normal' | 'large'; motion: 'full' | 'reduced' }

export type LessonStatus = 'locked' | 'current' | 'done';
export interface Progress {
  level: Level; contentVersion: string;
  /** Bài mà nút Học tiếp mở ra. null khi đã học hết. */
  next: { lessonId: string; stepIndex: number; steps: number } | null;
  lessons: Record<string, { status: LessonStatus; stars: number | null }>;
  /** Lớp 5: score luôn là null, web chỉ hiện label. */
  chapters: Record<string, { correct: number | null; questions: number; stars: number; maxStars: number; score: number | null; label: string }>;
}

export interface StepAttempt { stepId: string; answer: number; correct: boolean; usedHint: boolean; at: string }

export type SubmissionPayload =
  | { kind: 'lab2d'; mode: 'cards'; card: string }
  | { kind: 'lab2d'; mode: 'sliders'; weights: { up: number; spin: number; force: number } }
  | { kind: 'lab2d'; mode: 'code'; code: string }
  | { kind: 'lab3d'; mode: 'blocks'; workspace: unknown }
  | { kind: 'lab3d'; mode: 'code'; code: string }
  | { kind: 'verify'; weakest: number; thresholds: Record<string, number>; note: string };
/** provisional: tính trên trình duyệt. verified: máy chủ đã chấm. failed: máy chấm hỏng, sẽ chấm lại. */
export type SubmissionStatus = 'provisional' | 'verified' | 'needs_teacher' | 'failed';
export interface Submission { id: string; lessonId: string; status: SubmissionStatus; stars: number; message: string; createdAt: string }

export interface ApiError { error: { code: 'UNAUTHENTICATED' | 'FORBIDDEN' | 'NOT_FOUND' | 'INVALID' | 'LOCKED' | 'RATE_LIMITED' | 'INTERNAL'; message: string } }
