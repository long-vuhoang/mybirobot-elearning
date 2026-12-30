/** Hợp đồng giữa các màn và máy chủ, theo docs/03. remote.ts gọi máy chủ thật, fake.ts là dữ liệu giả của bản dùng thử. */
import type { AccountSlip, ApiError, AuditEntry, ClassLearning, ClassRank, Effect, Intro, LessonFinish, Me, NewStudent, Opinion, OpinionResult, Poll, PollAnswer, PollAsk, PollDraft, PollResult, Progress, Review, ReviewAnswer, ReviewFinish, RobotLook, RobotLooks, RobotName, RosterImport, RosterReply, SchoolClass, SchoolOverview, SchoolStudent, Settings, StepAttempt, StudentChange, StudentLearning, Submission, SubmissionPayload, SurveySwitch, XpGain } from 'contracts';

/** Nhóm đang xem kết quả: một lớp, hoặc cả một khối của một năm học. */
export type Group = { classId: string } | { year: string; grade: number };

export interface Api {
  login(input: { schoolCode: string; username: string; password: string }): Promise<Me>;
  logout(): Promise<void>;
  /** null khi chưa đăng nhập. */
  me(): Promise<Me | null>;
  saveSettings(settings: Partial<Settings>): Promise<Settings>;
  changePassword(input: { current: string; next: string }): Promise<void>;
  /** Đã xem xong hoặc bỏ qua một phần làm quen, lần sau không hiện nữa. */
  markSeen(intro: Intro): Promise<void>;
  robots(): Promise<RobotLooks>;
  saveRobot(name: RobotName, look: RobotLook): Promise<void>;
  progress(): Promise<Progress>;
  rank(): Promise<ClassRank>;
  saveStep(lessonId: string, stepIndex: number): Promise<void>;
  /** Máy chủ tính XP từ các lượt trả lời rồi báo lại. */
  sendAttempts(lessonId: string, attempts: StepAttempt[]): Promise<XpGain>;
  /** Học tới cuối bài lý thuyết. Máy chủ xét đã qua bài chưa. */
  completeLesson(lessonId: string): Promise<LessonFinish>;
  /** Sao gửi kèm chỉ là sao tạm. Máy chủ chấm lại rồi mới thành sao chính thức. */
  submitLab(lessonId: string, payload: SubmissionPayload, clientStars: number): Promise<Submission>;
  /** Hỏi lại một bài đã nộp, để biết đã chấm xong chưa. */
  submission(id: string): Promise<Submission>;
  /** Mở một lần ôn chương mới, hoặc trả về lần đang dở. */
  startReview(chapterId: string): Promise<Review>;
  /** Mỗi câu chỉ nhận câu trả lời đầu tiên. Gửi lại thì nhận đúng kết quả cũ. */
  answerReview(reviewId: string, questionId: string, answer: number): Promise<ReviewAnswer>;
  /** Nộp khi đã trả lời đủ. Nộp lại cũng ra kết quả cũ. */
  finishReview(reviewId: string): Promise<ReviewFinish>;
  /** Quản trị trường: kiểm tra danh sách lớp, hoặc tạo tài khoản. Phiếu có mật khẩu chỉ trả về đúng một lần. */
  importRoster(input: RosterImport): Promise<RosterReply>;
  /** Mọi lớp của trường, năm học mới nhất trước. */
  schoolClasses(): Promise<SchoolClass[]>;
  schoolOverview(year: string): Promise<SchoolOverview>;
  studentsIn(classId: string): Promise<SchoolStudent[]>;
  /** Tìm trong cả trường, gõ không dấu cũng ra. */
  findStudents(text: string): Promise<SchoolStudent[]>;
  schoolStudent(id: string): Promise<SchoolStudent>;
  addStudent(student: NewStudent): Promise<AccountSlip>;
  changeStudent(id: string, change: StudentChange): Promise<SchoolStudent>;
  resetPassword(studentId: string): Promise<AccountSlip>;
  /** Xóa hẳn, không lấy lại được. Phải gửi kèm đúng họ tên của em đó. */
  deleteStudent(id: string, displayName: string): Promise<void>;
  /** Nhật ký của trường, mới nhất trước. before là mã của dòng cuối đang có. */
  schoolAudit(before?: string): Promise<AuditEntry[]>;
  /** Phiếu ý kiến cuối chương, ẩn danh. null là em bỏ qua, chỉ để không hỏi lại. */
  sendOpinion(chapterId: string, opinion: Opinion | null): Promise<void>;
  /** Mở hay tắt phiếu ý kiến cho một lớp. */
  switchSurvey(classId: string, change: SurveySwitch): Promise<void>;
  /** Phiếu của trường đang chờ em trả lời, null là không có. */
  nextPoll(): Promise<PollAsk | null>;
  /** null là em không muốn trả lời, chỉ để không hỏi lại. */
  answerPoll(id: string, answers: PollAnswer[] | null): Promise<void>;
  /** Địa chỉ hình trường tải lên cho phiếu này. */
  pollPicture(id: string): string;
  polls(): Promise<Poll[]>;
  /** id là null thì tạo phiếu mới. */
  savePoll(id: string | null, draft: PollDraft): Promise<Poll>;
  uploadPollPicture(id: string, file: Blob): Promise<Poll>;
  copyPoll(id: string): Promise<Poll>;
  deletePoll(id: string): Promise<void>;
  switchPoll(id: string, classId: string, change: SurveySwitch): Promise<Poll>;
  /** Kết quả phiếu của trường. classId là null thì gộp mọi lớp. Dưới 5 phiếu thì máy chủ không trả số. */
  pollResult(id: string, classId: string | null): Promise<PollResult>;
  /** Bỏ một câu ở ô "Khác...", số đếm giữ nguyên. */
  deletePollOther(id: string, otherId: string): Promise<void>;
  classLearning(classId: string): Promise<ClassLearning>;
  studentLearning(id: string): Promise<StudentLearning>;
  effect(group: Group): Promise<Effect>;
  /** Kết quả phiếu cuối chương, đủ mọi chương của nhóm. */
  opinions(group: Group): Promise<OpinionResult[]>;
  /** Phiếu mới cho những em trong lớp còn dùng mật khẩu nhà trường phát. */
  reissueSlips(classId: string): Promise<AccountSlip[]>;
}

export class ApiFailure extends Error {
  readonly code: ApiError['error']['code'];
  constructor(code: ApiError['error']['code'], message: string) { super(message); this.code = code; }
}
/** Mất mạng, máy chủ đang tắt, hoặc mạng trường chen trang đăng nhập wifi vào. Gửi lại sau thì có thể được. */
export class Unreachable extends ApiFailure {
  constructor() { super('INTERNAL', 'Chưa kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'); }
}
