/** Mọi câu chữ của web nằm ở đây để dịch sau. Nội dung bài học không nằm ở đây. */
import type { LessonKind, Level } from 'contracts';

const KIND: Record<LessonKind, string> = { theory: 'Lý thuyết', lab2d: 'Thực hành 2D', lab3d: 'Thực hành 3D', verify: 'Thực hành 3D', review: 'Ôn chương' };

/** Tiểu học và THCS gọi học sinh là em. THPT gọi là bạn, học sinh tự xưng mình. */
export interface Voice { you: string; You: string; Me: string }
export const VOICES: Record<Level, Voice> = {
  lop5: { you: 'em', You: 'Em', Me: 'Em' },
  thcs: { you: 'em', You: 'Em', Me: 'Em' },
  thpt: { you: 'bạn', You: 'Bạn', Me: 'Mình' },
};

export const TEXT = {
  brand: 'MyBiRobot',
  brandHome: 'MyBiRobot, về trang chủ',
  mainNav: 'Chính',
  home: 'Trang chủ',
  path: 'Lộ trình',
  account: 'Tài khoản',
  className: (name: string) => `Lớp ${name}`,
  toLight: 'Đổi sang nền sáng',
  toDark: 'Đổi sang nền tối',
  drafting: 'đang soạn',
  kind: KIND,

  loadFailed: 'Chưa tải được trang này',
  loadFailedNote: 'Kiểm tra mạng rồi thử lại.',
  tryAgain: 'Thử lại',
  notFound: 'Không tìm thấy trang này',
  backHome: 'Về Trang chủ',
  backPath: 'Về Lộ trình',
  noCourse: 'Bài học đang được soạn',
  noCourseNote: 'Thầy cô sẽ báo khi có bài mới.',

  hello: (name: string) => `Chào ${name}`,
  chapterLine: (no: number, title: string) => `Chương ${no}: ${title}`,
  chapterNo: (no: number) => `Chương ${no}`,
  lessonProgress: 'Tiến độ bài đang học',
  stepOf: (step: number, all: number) => `Bước ${step} trên ${all}`,
  continue: 'Học tiếp',
  allDone: (v: Voice) => `${v.You} đã học hết lộ trình`,
  yourPath: (v: Voice) => `Lộ trình của ${v.you}`,
  filterLabel: 'Lọc theo loại bài',
  filters: { all: 'Tất cả', theory: 'Lý thuyết', lab2d: '2D', lab3d: '3D' },
  courseProgress: 'Tiến độ cả lộ trình',
  doneOf: (done: number, all: number) => `Đã xong ${done} trên ${all} bài`,
  done: 'Đã xong',
  lessonCount: (n: number) => `${n} bài`,
  reviewNote: 'Tính điểm chương',

  lessonsTotal: (n: number) => `${n} bài học`,
  labsTotal: (n: number) => `${n} bài thực hành`,
  state: { done: 'đã xong', current: 'đang học', locked: 'chưa mở' },
  starsEarned: (n: number) => `Đạt ${n} trên 3 sao`,
  atStep: (step: number, all: number) => `đang ở bước ${step} trên ${all}`,
  lockedNote: 'Làm xong các bài trước để mở',
  backToCurrent: 'Về bài đang học',
  learnAgain: 'Học lại',

  exitLesson: 'Thoát, tiến độ đã được lưu',
  dontKnow: (v: Voice) => `${v.Me} chưa biết`,
  check: 'Kiểm tra',
  next: 'Tiếp tục',
  finish: 'Hoàn thành bài',
  retry: 'Thử lại',
  feedback: { correct: 'Đúng rồi', guessWrong: 'Chưa phải, nhưng đoán là để học', wrong: 'Gần đúng rồi, thử lại nhé', hint: 'Gợi ý' },
  openPad: 'Mở giấy nháp',
  closePad: 'Xóa và cất giấy nháp',
  pad: 'Giấy nháp',
  note: {
    guess: 'Cứ đoán thử, câu này không tính điểm.', drag: 'Kéo nút tròn để di chuyển vật.', dragThenPick: 'Kéo nút tròn để thử, rồi chọn câu trả lời.',
    weight: 'Kéo nút tròn để đổi mức điểm.', slide: 'Kéo nút tròn để tìm câu trả lời.', joint: 'Bấm từng câu trả lời để xem khớp đó nằm ở đâu.', pick: 'Chọn một câu trả lời.',
  },

  distanceSlider: 'Khoảng cách từ khuỷu tới vật',
  angleSlider: 'Góc cánh tay so với phương thẳng đứng',
  armAt: (cm: string, nm: string) => `Vật cách khuỷu ${cm} cm, mô-men ${nm} N·m`,
  armFeels: (effort: string) => `Động cơ thấy ${effort.toLowerCase()}`,
  angleAt: (deg: number, nm: string) => `Cánh tay ở góc ${deg} độ, mô-men ${nm} N·m`,
  torqueAtElbow: 'Mô-men ở khuỷu',
  motorFeels: 'Động cơ thấy',
  holdLimit: (nm: string) => `Giữ lâu tối đa ${nm} N·m`,
  tooHeavyFrom: 'Quá sức từ đây',
  effort: { light: 'Nhẹ', medium: 'Hơi nặng', heavy: 'Nặng', over: 'Quá nặng' },
  angle: (deg: number) => `Góc ${deg}°`,
  torqueAxis: 'Mô-men (N·m)',
  robotAlt: { biped: 'Robot MyBipedal nhìn từ bên cạnh', arms: 'Robot hai tay MyBimanual' },

  widget: {
    balanced: 'Nằm ngang', tiltLeft: 'Nghiêng sang trái', tiltRight: 'Nghiêng sang phải', leftSide: 'Bên trái', rightSide: 'Bên phải', rightBox: 'Vị trí hộp bên phải',
    driver: 'Bánh dẫn', driven: 'Bánh bị dẫn', teeth: 'răng', drivenTeeth: 'Số răng của bánh bị dẫn', strength: 'Sức quay', speed: 'Tốc độ', rpm: 'vòng/phút',
    gearsAt: (teeth: number, nm: string, rpm: string) => `Bánh bị dẫn ${teeth} răng, mô-men ${nm} N·m, ${rpm} vòng mỗi phút`,
    gearsWords: (driven: number, driver: number) => (driven === driver ? 'Hai bánh răng bằng nhau' : `Bánh bị dẫn to gấp ${String(Math.round((driven / driver) * 10) / 10).replace('.', ',')} lần, quay chậm hơn và khỏe hơn`),
    target: 'Đích', jointAngle: 'Góc khớp', oneSecond: '1 giây', stiffness: 'Độ cứng Kp', damping: 'Độ hãm Kd', overshoot: 'Vọt quá', remaining: 'Còn lệch',
    springAt: (kp: string, kd: string, over: string, error: string) => `Kp ${kp}, Kd ${kd}: vọt quá ${over} độ, sau một giây còn lệch ${error} độ`,
    massCenter: 'Trọng tâm', falling: 'Ngã', standing: 'Vẫn đứng vững', marginOf: (cm: string) => `Còn cách mép ${cm} cm`, leanAt: (degrees: string) => `Nghiêng ${degrees} độ.`, front: 'Phía trước', back: 'Phía sau',
    hip: 'Khớp hông', knee: 'Khớp gối', elbow: 'Khớp khuỷu',
    way: 'Cách làm', total: 'Tổng', highest: 'Điểm cao nhất', rewardFor: (term: string) => `Điểm thưởng: ${term.toLowerCase()}`, penaltyFor: (term: string) => `Mức phạt: ${term.toLowerCase()}`,
    runs: (n: number) => `Đã tập ${n} lượt`, runsLabel: 'Số lượt đã tập', litCells: (n: number) => `${n} ô đã sáng`, startCell: 'Xuất phát',
    routeAt: (x: number, y: number) => `Robot nhìn sang phải. Cờ cách ${x} ô về bên phải${y ? `, ${Math.abs(y)} ô về phía ${y > 0 ? 'trên' : 'dưới'}` : ''}.`,
  },

  streak: (n: number) => `Chuỗi ${n} ngày`,
  streakNone: 'Chuỗi ngày học',
  streakToday: 'Hôm nay đã học. Mai gặp lại nhé.',
  streakWaiting: 'Trả lời đúng một câu hôm nay để nối tiếp chuỗi.',
  streakStart: 'Trả lời đúng một câu để bắt đầu chuỗi.',
  weekDays: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
  studied: 'có học', notStudied: 'chưa học',

  accountTabs: 'Cài đặt',
  accountTitle: (v: Voice) => `Thông tin của ${v.you}`,
  fullName: 'Họ và tên', classLabel: 'Lớp', school: 'Trường', username: 'Tên đăng nhập',
  accountNote: (v: Voice) => `Nhà trường quản lý các thông tin này. Có gì sai, ${v.you} báo thầy cô chủ nhiệm.`,
  changePassword: 'Đổi mật khẩu', currentPassword: 'Mật khẩu hiện tại', newPassword: 'Mật khẩu mới', passwordRule: 'Ít nhất 8 ký tự.', passwordSaved: 'Đã đổi mật khẩu',
  logout: 'Đăng xuất',
  screen: 'Màn hình học',
  theme: 'Nền', themeNote: 'Tối đỡ chói, sáng dễ đọc ngoài trời.', dark: 'Tối', light: 'Sáng',
  textSize: 'Cỡ chữ', textSizeNote: 'Áp dụng cho mọi bài học.', normal: 'Vừa', large: 'Lớn',
  motion: 'Chuyển động', motionNote: (v: Voice) => `Bớt chuyển động nếu ${v.you} thấy chóng mặt.`, full: 'Đủ', reduced: 'Bớt',
  sound: 'Âm thanh', soundNote: 'Tiếng ting ting khi trả lời đúng.', on: 'Bật', off: 'Tắt',

  loginTitle: 'Vào học',
  loginNote: 'Dùng tài khoản nhà trường phát. Bài học sẽ tự đúng với lớp của người đăng nhập.',
  schoolCode: 'Mã trường', password: 'Mật khẩu', login: 'Đăng nhập',
  forgot: 'Quên mật khẩu? Nhờ thầy cô chủ nhiệm đặt lại.',
  loginRobot: 'Robot hai chân MyBipedal',

  // Chỉ có ở bản phát triển và bản duyệt.
  demoTitle: 'Bản duyệt: vào bằng học sinh mẫu',
  skipLab: 'Bỏ qua để học bài sau',
  notReady: 'Bài này đang soạn',
  notReadyNote: 'Nội dung sẽ do người soạn bài cung cấp.',
  notBuilt: 'Màn này chưa dựng',
  notBuiltNote: { lab2d: 'Phòng thực hành 2D nằm ở giai đoạn 2.', lab3d: 'Phòng thực hành 3D nằm ở giai đoạn 3.', verify: 'Màn kiểm định nằm ở giai đoạn 5.', review: 'Ôn chương nằm ở giai đoạn 5.', theory: '' } satisfies Record<LessonKind, string>,
} as const;

/** Số theo cách viết tiếng Việt: dấu phẩy thập phân, dấu trừ thật, bỏ số 0 thừa. */
export const formatNumber = (value: number, digits = 1): string => String(Number(value.toFixed(digits))).replace('.', ',').replace('-', '−');
