/** Xưng hô, cách viết số và những câu dùng ở từ hai phần trở lên. Câu riêng của phần nào nằm ở text.ts của phần đó. */
import type { LessonKind, Level } from 'contracts';

const KIND: Record<LessonKind, string> = { theory: 'Lý thuyết', lab2d: 'Thực hành 2D', lab3d: 'Thực hành 3D', verify: 'Thực hành 3D', review: 'Ôn chương' };

/** Tiểu học và THCS gọi học sinh là em. THPT gọi là bạn, học sinh tự xưng mình. */
export interface Voice { you: string; You: string; Me: string }
export const VOICES: Record<Level, Voice> = {
  lop5: { you: 'em', You: 'Em', Me: 'Em' },
  thcs: { you: 'em', You: 'Em', Me: 'Em' },
  thpt: { you: 'bạn', You: 'Bạn', Me: 'Mình' },
};

export const COMMON = {
  brand: 'MyBiRobot',
  className: (name: string) => `Lớp ${name}`,
  drafting: 'đang soạn',
  kind: KIND,
  notFound: 'Không tìm thấy trang này',
  noCourse: 'Bài học đang được soạn',
  noCourseNote: 'Thầy cô sẽ báo khi có bài mới.',
  lessonProgress: 'Tiến độ bài đang học',
  continue: 'Học tiếp',
  courseProgress: 'Tiến độ cả lộ trình',
  lockedNote: 'Làm xong các bài trước để mở',
  streak: (n: number) => `Chuỗi ${n} ngày`,
  username: 'Tên đăng nhập',
} as const;

/** Số theo cách viết tiếng Việt: dấu phẩy thập phân, dấu trừ thật, bỏ số 0 thừa. */
export const formatNumber = (value: number, digits = 1): string => String(Number(value.toFixed(digits))).replace('.', ',').replace('-', '−');
