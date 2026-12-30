/**
 * Hợp đồng dữ liệu của MyBiRobot Học. Đây là nguồn sự thật cho web, API, máy chấm và người soạn bài.
 * Schema kiểm tra lúc chạy nằm ở schemas.ts và phải khớp từng kiểu dưới đây.
 */

// ───────────── Cấp học và bài học ─────────────
export type Level = 'lop5' | 'thcs' | 'thpt';
export type LessonKind = 'theory' | 'lab2d' | 'lab3d' | 'verify' | 'review';

/** content/<level>/course.json */
export interface Course { level: Level; title: string; about: string; picture: string; chapters: Chapter[] }
export interface Chapter { id: string; title: string; about: string; picture: string; lessons: LessonRef[] }
/** Thứ tự trong mảng là thứ tự học. Bài cuối của mỗi chương luôn là review. */
export interface LessonRef {
  id: string; title: string; kind: LessonKind; picture: string; ask?: string; sdkLesson?: string; sdkReady?: boolean; status: 'ready' | 'needs-content';
  /** Bài này để làm gì. Một câu, hiện ở khung mô tả trên Trang chủ. */
  purpose: string;
  /** Học xong làm được gì. Đi sau chữ "Học xong em sẽ" nên bắt đầu bằng động từ. */
  outcome: string;
  /** Hình động minh họa. Trong content/ là tên tệp ở content/demos, xuống tới trình duyệt là địa chỉ đầy đủ. Không có thì khung dùng picture. */
  demo?: string;
}

export type Lesson = TheoryLesson | Lab2dLesson | Lab3dLesson | VerifyLesson | ReviewLesson;
interface LessonBase { id: string; title: string; sources: Source[] }
export interface Source { title: string; url: string }

// ───────────── Bài lý thuyết ─────────────
export interface TheoryLesson extends LessonBase {
  kind: 'theory'; steps: Step[];
  /** Ngưỡng qua bài, phần trăm điểm của các câu bắt buộc, từ 1 đến 100. Không ghi thì là 50. */
  passPercent?: number;
}
export interface Step {
  id: string;
  /** Câu hỏi hoặc việc cần làm. Tối đa 2 dòng ở khổ 728 px. */
  title: string;
  /** true: câu đoán mở bài, trả lời sai vẫn đi tiếp. */
  guess?: boolean;
  /** Câu hỏi thêm: có XP nhưng không tính vào ngưỡng qua bài. */
  bonus?: boolean;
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
  | { type: 'armSlider'; massKg: number; fromCm: number; minCm: number; maxCm: number; stepCm: number; limitNm: number; show: Show }
  | { type: 'armAngle'; massKg: number; lengthM: number; fromDeg: number; stepDeg: number }
  | { type: 'formula'; terms: { symbol: string; meaning?: string; quantity?: Quantity }[] }
  | { type: 'robotJoint'; robot: 'biped' | 'arms'; marks: { x: number; y: number }[] }
  /** Bập bênh hai vật. Học sinh kéo vật bên phải. */
  | { type: 'seesaw'; leftKg: number; leftCm: number; rightKg: number; fromCm: number; minCm: number; maxCm: number; stepCm: number; show: Show }
  /** Hai bánh răng. Học sinh đổi số răng của bánh bị dẫn. */
  | { type: 'gears'; driverTeeth: number; fromTeeth: number; minTeeth: number; maxTeeth: number; stepTeeth: number; motorNm: number; motorRpm: number; show: Show }
  /** Khớp có độ cứng Kp và độ hãm Kd đi tới một góc. Học sinh chỉnh một trong hai, số kia là fixed. */
  | { type: 'spring'; adjust: 'kp' | 'kd'; fixed: number; targetDeg: number; loadNm: number; from: number; min: number; max: number; step: number }
  /** Trọng tâm so với bàn chân. Số dương là nghiêng ra trước. */
  | { type: 'lean'; footCm: number; heightCm: number; fromCm: number; minCm: number; maxCm: number; stepCm: number; show: Show }
  /** Một khớp nhìn từ bên cạnh, robot quay mặt sang phải. Dấu của góc theo đúng robot thật. ghostDeg là tư thế cần bắt chước. */
  | { type: 'joint'; part: 'hip' | 'knee' | 'elbow'; fromDeg: number; minDeg: number; maxDeg: number; stepDeg: number; ghostDeg?: number; show: Show }
  /** Bảng chấm điểm: tổng = trọng số × giá trị. Học sinh chỉnh trọng số của terms[adjust]. penalty: số hạng bị trừ. */
  | { type: 'score'; terms: { label: string; weight: number; penalty?: boolean }[]; rows: { label: string; values: number[] }[]; adjust: number; from: number; min: number; max: number; step: number }
  /** Hành lang có ngôi sao ở cuối, học bằng Q-learning. Học sinh kéo số lượt đã tập. */
  | { type: 'qline'; cells: number; alpha: number; gamma: number; maxRuns: number; show: Show }
  /** Đường đi của robot trên lưới. programs[i] ứng với options[i], chỉ vẽ ra sau khi kiểm tra. */
  | { type: 'route'; goal: { x: number; y: number }; programs: RouteStep[][] }
  /** Một đại lượng phụ thuộc một đại lượng: y = factor × x^power, hoặc y = factor × base^(x^power) nếu có base. */
  | { type: 'relation'; input: { label: string; unit: string; from: number; min: number; max: number; step: number }; output: { label: string; unit: string; factor: number; power: number; base?: number; digits: number }; limit?: { value: number; label: string } };
/** Lớp 5 dùng words: không hiện số đo có đơn vị vật lý. */
export type Show = 'numbers' | 'words';
export type RouteStep = 'start' | 'forward' | 'left' | 'right';
/** Mỗi đại lượng có một màu cố định trong toàn bộ web. */
export type Quantity = 'force' | 'distance' | 'torque';

// ───────────── Bài thực hành ─────────────
/** Ba nhóm điều kiện cho sao 1, 2, 3. Cộng dồn: sao 3 cần đạt cả ba nhóm. */
export type StarRules<R> = [R[], R[], R[]];
/** Hai gợi ý mở lần lượt: câu đầu chỉ hướng nghĩ, câu sau cụ thể hơn. Không câu nào là lời giải. Mở gợi ý không ảnh hưởng tới sao hay XP. */
export type LabHints = [string, string];

export interface Lab2dLesson extends LessonBase {
  kind: 'lab2d'; env: 'pendulum' | 'cartpole'; mode: 'cards' | 'sliders' | 'code' | 'manual' | 'pd';
  task: string; hints: LabHints; seeds: number[];
  start: { card?: string; weights?: { up: number; spin: number; force: number }; code?: string; /** Có thì học sinh thấy ba núm chỉnh. Không có thì dùng mặc định và không hiện núm. */ network?: NetworkSettings };
  stars: StarRules<Lab2dRule>;
}
/** Ba núm của mạng nơ-ron. Mỗi môi trường chỉ dùng một phần các mức này, xem network.ts. */
export interface NetworkSettings { hidden: 4 | 8 | 16 | 32 | 48 | 64; learningRate: 0.0001 | 0.001 | 0.0025 | 0.005 | 0.05; games: 30 | 50 | 60 | 100 | 150 | 200 | 300 | 400 }
export type Lab2dRule = { rule: 'winsAtLeast'; wins: number } | { rule: 'meanTorqueAtMost'; nm: number }
  /** Xe đẩy: số bước giữ được, trung bình mọi seed. everySeed: seed kém nhất cũng phải đạt. */
  | { rule: 'meanStepsAtLeast'; steps: number; everySeed?: boolean };

export interface Lab3dLesson extends LessonBase {
  kind: 'lab3d';
  /** Mã bài trong packages/lessons của SDK. Cảnh, khối, code cho sẵn và checks đọc từ đó, không chép lại. */
  sdkLesson: string;
  task: string;
  hints: LabHints;
  stars: StarRules<Lab3dRule>;
}
export type Lab3dRule =
  | { rule: 'sdkChecks' }
  | { rule: 'goalWithin'; meters: number }
  | { rule: 'maxBlocks'; blocks: number }
  | { rule: 'passesWithGoals'; goals: { x: number; y: number; radius: number }[] }
  | { rule: 'passesWithFaults'; faults: Partial<Record<'delayMs' | 'kpScale' | 'torqueScale' | 'extraMass' | 'friction' | 'sensorNoise', number>> };

export interface VerifyLesson extends LessonBase {
  kind: 'verify'; policyId: string; task: string; hints: LabHints;
  weakest: { question: string; options: string[]; choice: number; correct: string; wrong: string };
  stars: StarRules<VerifyRule>;
}
/** Phần của bài kiểm định được gửi xuống trình duyệt: không có đáp án và lời giải thích của câu hỏi. */
export type VerifyTask = Omit<VerifyLesson, 'weakest'> & { weakest: Pick<VerifyLesson['weakest'], 'question' | 'options'> };
export type VerifyRule = { rule: 'weakestFound' } | { rule: 'allThresholdsFound' } | { rule: 'teacherAccepted' };

// ───────────── Ôn chương ─────────────
/** Ngân hàng câu hỏi chỉ nằm ở máy chủ. Trình duyệt nhận ReviewQuestion, không nhận đáp án. */
export interface ReviewLesson extends LessonBase { kind: 'review'; bank: (Step & { lessonId: string })[] }
/** options đã được máy chủ xáo thứ tự riêng cho lần ôn này. */
export type ReviewQuestion = Pick<Step, 'id' | 'title' | 'widget' | 'options'>;
/** Máy chủ trả về sau khi học sinh trả lời. answer là vị trí theo thứ tự lựa chọn đã xáo, giống như lúc gửi lên. */
export interface ReviewAnswer { questionId: string; answer: number; correct: boolean; explanation: string }
/** Một lần ôn đang làm. answered chỉ có những câu đã trả lời, nên không lộ đáp án của câu chưa làm. */
export interface Review { id: string; chapterId: string; questions: ReviewQuestion[]; answered: ReviewAnswer[] }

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
export interface Me { id: string; displayName: string; username: string; role: Role; school: { code: string; name: string }; class: { id: string; name: string; grade: number; level: Level } | null; settings: Settings; /** Đang dùng mật khẩu nhà trường phát. Phải đổi rồi mới vào học được. */ mustChangePassword: boolean; /** Những phần làm quen đã xem. Nhớ ở tài khoản vì máy trường dùng chung. */ seen: Intro[] }
/** welcome: các slide chào học sinh mới. tour: mũi tên chỉ từng chỗ trên web. build: đã tự tay lắp xong robot, mở phần trang trí và các trò chơi. playground: đã được mời vào Playground sau khi học hết. */
export type Intro = 'welcome' | 'tour' | 'build' | 'playground';
export interface Settings { theme: 'dark' | 'light'; textSize: 'normal' | 'large'; motion: 'full' | 'reduced'; sound: 'on' | 'off' }

// ───────────── Robot của em ─────────────
/** Trang trí robot. Chỉ là phần vẽ, không bao giờ đưa vào mô phỏng. Tên bộ phận, sticker và phụ kiện là chữ tự do: web gặp tên lạ thì bỏ qua, nên thêm món mới không phải sửa ở đây. */
export type RobotName = 'biped' | 'arms';
type Triple = [number, number, number];
/** at và normal tính theo hệ tọa độ của chính bộ phận đó, đơn vị mét. */
export interface RobotSticker { kind: string; part: string; at: Triple; normal: Triple; size: number; spin: number }
/** Một nét cọ trên một bộ phận. path: mỗi điểm sáu số nguyên, gồm vị trí theo phần mười mm rồi hướng mặt theo phần trăm. color null là cục tẩy. */
export interface RobotStroke { part: string; color: string | null; size: number; path: number[] }
export interface RobotLook { /** Màu #RRGGBB theo tên bộ phận. */ colors: Record<string, string>; /** Mỗi chỗ đeo một món, ví dụ hat: santa. */ wear: Record<string, string>; stickers: RobotSticker[]; strokes: RobotStroke[] }
/** null: chưa trang trí. */
export type RobotLooks = Record<RobotName, RobotLook | null>;

export type LessonStatus = 'locked' | 'current' | 'done';
export interface Progress {
  level: Level; contentVersion: string;
  /** Bài mà nút Học tiếp mở ra. null khi đã học hết. */
  next: { lessonId: string; stepIndex: number; steps: number; /** Mã những câu đã đi qua mà chưa trả lời được. */ skipped: string[] } | null;
  lessons: Record<string, { status: LessonStatus; stars: number | null }>;
  streak: Streak;
  /** Tổng XP từ trước tới nay. Không phải điểm học tập nên lớp 5 cũng thấy. */
  xp: number;
  /** correct là lần ôn có nhiều câu đúng nhất. Lớp 5: correct và score luôn là null, web chỉ hiện label. */
  chapters: Record<string, { correct: number | null; questions: number; stars: number; maxStars: number; score: number | null; label: string; /** Còn bài thực hành đang chấm lại nên điểm có thể đổi. */ provisional?: boolean }>;
  /** Mã chương đang chờ em góp ý: chương xong gần nhất, chưa hỏi lần nào, và lớp đang mở phiếu. Không có thì là null. */
  survey: string | null;
}
/** Trả về khi nộp xong lần ôn. Điểm chương nằm ở progress.chapters. */
export interface ReviewFinish {
  /** Số câu đúng của chính lần này. null với lớp 5. */
  correct: number | null;
  /** Những bài có câu trả lời sai, theo thứ tự lộ trình. */
  weakLessons: string[];
  progress: Progress;
}

/** Chuỗi ngày học. Một ngày được tính khi có ít nhất một câu trả lời đúng hoặc một bài thực hành đã nộp, theo giờ Việt Nam. */
export interface Streak { days: number; today: boolean; /** Bảy ngày gần nhất, ngày cuối là hôm nay. */ week: boolean[] }

/** Xếp hạng trong lớp theo XP của tuần này, đã sắp từ cao xuống thấp. */
export interface ClassRank { /** Thứ Hai đầu tuần, giờ Việt Nam, dạng 2026-12-28. */ week: string; rows: RankRow[] }
/** Về bạn khác chỉ có tên gọi như "Hà My", không có họ, mã hay tên đăng nhập. rank là null khi tuần này chưa có XP. */
export interface RankRow { rank: number | null; name: string; xp: number; me: boolean }

/** answer là null khi học sinh bỏ qua câu, lúc đó correct là false. */
export interface StepAttempt { stepId: string; answer: number | null; correct: boolean; usedHint: boolean; at: string }
/** Trả về sau khi gửi lượt trả lời. */
export interface XpGain {
  /** XP của các lượt vừa gửi, tính như làm lần đầu. Chỉ để số nhảy trên màn, ôn lại bài cũ cũng có. */
  worth: number;
  /** Phần thật sự được cộng. Bài đã xong thì luôn là 0. */
  gained: number;
  /** Tổng XP sau khi cộng. */
  xp: number;
}
/** Trả về khi học tới cuối bài lý thuyết. redo trống là đã qua bài, không thì là mã những câu phải làm lại. */
export interface LessonFinish { redo: string[]; progress: Progress }

export type SubmissionPayload =
  | { kind: 'lab2d'; mode: 'cards'; card: string }
  | { kind: 'lab2d'; mode: 'sliders'; weights: { up: number; spin: number; force: number } }
  | { kind: 'lab2d'; mode: 'code'; code: string; network?: NetworkSettings }
  | { kind: 'lab3d'; mode: 'blocks'; workspace: unknown }
  | { kind: 'lab3d'; mode: 'code'; code: string }
  | { kind: 'verify'; weakest: number; /** Mức bắt đầu ngã theo từng điều kiện. null: mức nào cũng còn đi được. Không có khóa: chưa trả lời. */ thresholds: Record<string, number | null>; note: string };
/** Từng câu của bài kiểm định đúng hay chưa. thresholds là số điều kiện đã nêu đúng trên of điều kiện.
 *  note: none chưa viết, held đã viết nhưng còn thiếu sao trước, waiting chờ thầy cô chấm, accepted hoặc declined khi đã chấm. */
export interface VerifyResult { weakest: boolean; thresholds: number; of: number; note: 'none' | 'held' | 'waiting' | 'accepted' | 'declined' }
/** provisional: tính trên trình duyệt. verified: máy chủ đã chấm. needs_teacher: sao hiện có là chính thức, còn phần viết chờ thầy cô. failed: máy chấm hỏng, sẽ chấm lại. */
export type SubmissionStatus = 'provisional' | 'verified' | 'needs_teacher' | 'failed';
export interface Submission { id: string; lessonId: string; status: SubmissionStatus; stars: number; /** XP từ những sao mới của lần nộp này. Chỉ là số tạm khi stars còn tạm. */ gained: number; message: string; createdAt: string; /** Chỉ có ở bài kiểm định. */ verify?: VerifyResult }

export interface ApiError { error: { code: 'UNAUTHENTICATED' | 'FORBIDDEN' | 'NOT_FOUND' | 'INVALID' | 'LOCKED' | 'RATE_LIMITED' | 'INTERNAL'; message: string } }

// ───────────── Quản trị trường ─────────────
// Luật ở docs/13. Kết quả học và phiếu ý kiến ở mục riêng bên dưới, luật ở docs/16.
/** Một dòng trong tệp Excel, giữ nguyên chữ quản trị đã gõ. Khối để dạng chữ, vì ô gõ sai cũng phải tới được máy chủ để báo đúng dòng. */
export interface RosterRow { /** Số dòng quản trị nhìn thấy trong Excel. */ line: number; displayName: string; grade: string; className: string }
/** save là false thì chỉ kiểm tra, không ghi gì. confirmed: quản trị đã xem các cảnh báo và vẫn muốn tạo. */
export interface RosterImport { /** Dạng 2026-2027. */ schoolYear: string; save: boolean; confirmed: boolean; rows: RosterRow[] }
/** column là null khi lỗi không thuộc riêng ô nào, ví dụ hai em trùng cả tên và lớp. message là câu hiện được ngay. */
export interface RosterProblem { line: number; column: 'displayName' | 'grade' | 'className' | null; message: string }
/** Chỗ có thể tạo trùng tài khoản. Không phải lỗi, nhưng chưa confirmed thì chưa tạo. line là null khi nói về cả tệp. */
export interface RosterWarning { line: number | null; message: string }
/** added: số em sẽ được tạo, hoặc vừa tạo. kept: số em đã có từ trước, giữ nguyên. */
export interface RosterClass { name: string; grade: number; added: number; kept: number }
/** Còn problems thì chưa ghi dòng nào. slips chỉ có khi vừa ghi xong. */
export interface RosterReply { problems: RosterProblem[]; warnings: RosterWarning[]; classes: RosterClass[]; slips: AccountSlip[] }
/** Phiếu phát cho học sinh. Mật khẩu chỉ có ở đây và chỉ gửi đúng một lần, máy chủ không giữ lại. */
export interface AccountSlip { studentId: string; displayName: string; className: string; username: string; password: string }

export interface SchoolClass { id: string; name: string; grade: number; schoolYear: string; students: number; /** Số em còn dùng mật khẩu nhà trường phát. */ onFirstPassword: number; /** Lớp đang mở phiếu ý kiến. */ surveyOpen: boolean }
export interface SchoolStudent { id: string; displayName: string; username: string; class: { id: string; name: string }; /** Còn dùng mật khẩu nhà trường phát, tức là chưa đăng nhập lần nào hoặc vừa được đặt lại. */ onFirstPassword: boolean; locked: boolean }
export interface NewStudent { displayName: string; classId: string }
/** Chỉ gửi những gì muốn đổi, ít nhất một thứ. */
export interface StudentChange { displayName?: string; classId?: string; locked?: boolean }
export interface SchoolOverview { classes: number; students: number; /** Số em đã tự đặt mật khẩu. */ signedIn: number; /** Số em có học trong tuần này, giờ Việt Nam. */ activeThisWeek: number }

/** roster: nhập danh sách từ Excel. */
export type AuditAction = 'roster' | 'add' | 'rename' | 'move' | 'lock' | 'unlock' | 'reset_password' | 'reissue' | 'delete' | 'survey_open' | 'survey_close' | 'poll_add' | 'poll_edit' | 'poll_open' | 'poll_close' | 'poll_delete';
/** student là null khi việc đó không nhắm vào một em, hoặc em đó đã bị xóa hẳn. actor là null khi tài khoản quản trị không còn, hoặc việc làm bằng lệnh trên máy chủ. */
export interface AuditEntry { id: string; at: string; actor: string | null; action: AuditAction; student: string | null; /** Số em trong một việc làm hàng loạt: nhập danh sách, cấp lại phiếu. */ count: number | null; /** Lớp được mở hay tắt phiếu ý kiến. */ className: string | null; /** Tên phiếu của trường. null khi phiếu đã xóa. */ poll: string | null }

// ───────────── Phiếu ý kiến cuối chương ─────────────
// Luật ở docs/16. Ẩn danh: không kiểu nào ở đây có mã hay tên của em trả lời.
/** Bốn câu, mỗi câu một lựa chọn: chương dễ hay khó, có thích không, có muốn học tiếp về robot không, có giúp hiểu hơn bài ở lớp không. */
export interface Opinion {
  fit: 'too_easy' | 'right' | 'hard' | 'too_hard';
  liking: 'love' | 'like' | 'neutral' | 'dislike';
  more: 'yes' | 'maybe' | 'no';
  helps: 'a_lot' | 'a_little' | 'not_yet' | /** Chưa học phần này ở lớp. */ 'not_taught';
}
/** opinion là null khi em bỏ qua: chỉ để không hỏi lại. */
export interface OpinionReply { opinion: Opinion | null }
/** Mở phiếu thì nhà trường phải xác nhận cả hai điều. Tắt thì không cần. */
export type SurveySwitch = { open: true; /** Có thầy cô ở đó khi các em trả lời. */ supervised: true; /** Đã thông báo cho phụ huynh. */ parentsTold: true } | { open: false };

// ───────────── Phiếu khảo sát của trường ─────────────
// Trường tự soạn. Luật ở docs/16, phần kiểm tra ở poll.ts. Cũng ẩn danh như phiếu cuối chương.
/** Hình trên lời mời. own là GIF hoặc ảnh trường tải lên. */
export type PollPicture = 'kitten' | 'robot' | 'none' | 'own';
/** options trống với câu Có / Không. other: có ô "Khác..." để tự viết. */
export interface PollQuestion { id: string; ask: string; kind: 'yes_no' | 'one' | 'many'; options: string[]; other: boolean }
export interface PollDraft { title: string; picture: PollPicture; questions: PollQuestion[] }
/** Một phiếu như học sinh thấy. */
export interface PollAsk extends PollDraft { id: string }
/** classes chỉ gồm những lớp từng được mở phiếu này. answered không tính em bỏ qua. Đã có phiếu trả lời thì không sửa câu hỏi được nữa. */
export interface Poll extends PollAsk { answered: number; classes: { id: string; open: boolean; answered: number }[] }
/** picks là vị trí đáp án. Có / Không thì 0 là Có. */
export interface PollAnswer { questionId: string; picks: number[]; other: string | null }
/** null khi em không muốn trả lời: chỉ để không hỏi lại. */
export interface PollReply { answers: PollAnswer[] | null }

// ───────────── Kết quả học tập, cho nhà trường ─────────────
// Luật và cách tính ở docs/16, phần dùng chung ở report.ts. Mọi tỉ lệ là phần trăm đã làm tròn, null là chưa có gì để tính.
/** Vì sao cần để ý một em. chapter đếm từ 1. */
export type Watch = { why: 'idle'; days: number } | { why: 'hard'; percent: number; chapter: number } | { why: 'stuck'; lesson: string; tries: number };
export interface PupilLearning {
  id: string; displayName: string; /** Đã tự đặt mật khẩu. */ signedIn: boolean;
  /** Chương đang học, đếm từ 1. null khi chưa học gì. */ chapter: number | null; /** Số bài đã xong. */ done: number;
  /** Đúng ngay lần đầu. */ first: number | null;
  /** Điểm chương trung bình như "7,4", hoặc lời nhận xét với lớp 5. */ mark: string | null;
  /** Số ngày từ lần học gần nhất, 0 là hôm nay. */ daysAgo: number | null; watch: Watch | null;
}
export interface ClassLearning { /** Số bài của cả lộ trình. */ lessons: number; pupils: PupilLearning[] }
export interface ChapterLearning { id: string; title: string; done: number; of: number; first: number | null; stars: number; maxStars: number; mark: string | null }
export interface StudentLearning extends PupilLearning { class: { id: string; name: string }; lessons: number; stars: number; maxStars: number; /** Số câu có xem gợi ý. */ hints: number; chapters: ChapterLearning[]; /** Bài nên học lại, nhiều câu sai nhất trước. */ again: { lesson: string; chapter: number; wrong: number; of: number; hints: number }[] }
/** Kết quả học của một lớp hoặc một khối. weeks là tám tuần gần nhất, from là thứ Hai. */
export interface Effect {
  students: number; signedIn: number; first: number | null; weeks: { from: string; students: number }[];
  chapters: { id: string; title: string; /** Số em đã xong chương. */ finished: number; first: number | null; mark: string | null }[];
  /** Câu nhiều em sai ở lần đầu nhất. */ hard: { ask: string; lesson: string; chapter: number; wrong: number; of: number }[];
  rooms: { id: string; name: string; students: number; signedIn: number; first: number | null; watch: number }[];
}
/** Phiếu cuối chương của một chương. counts là null khi chưa đủ 5 phiếu. votes chỉ đếm những lớp được gộp. leftOut là tên các lớp chưa đủ phiếu nên để ra ngoài. */
export interface OpinionResult { chapterId: string; title: string; votes: number; counts: { [K in keyof Opinion]: Record<Opinion[K], number> } | null; leftOut: string[] }
/** Kết quả một phiếu của trường. questions là null khi chưa đủ 5 phiếu. picks theo đúng thứ tự đáp án. */
export interface PollResult { votes: number; questions: { id: string; picks: number[]; other: number }[] | null; /** Chữ ở ô "Khác...", xếp theo bảng chữ cái. */ others: { id: string; questionId: string; text: string }[]; leftOut: string[] }

// ───────────── Góp ý ─────────────
/** Góp ý của người dùng thử, gửi thẳng vào hòm thư của dự án. Không có tên hay tài khoản của người gửi. */
export interface Feedback {
  kind: 'bug' | 'content' | 'experience'; role: 'student' | 'teacher' | 'tester'; text: string;
  /** Tên màn, và tiêu đề đang hiện trên màn đó. */ screen: string; detail?: string;
  /** Đường dẫn trong web, không có tên miền. */ address: string; /** Cỡ màn và trình duyệt. */ device: string;
}
