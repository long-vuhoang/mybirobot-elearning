import type { Lab3dRule } from 'contracts';
import type { Check } from 'lessons';
import { formatNumber as num, type Voice } from '../lang/index.ts';

/** Chữ trên khối ứng với lệnh mà các bài khối bắt buộc dùng. */
export const BLOCK_LABEL: Record<string, string> = {
  start: 'khởi động robot', moveBy: 'đi', getGoal: 'khoảng cách tới cờ', setVelocity: 'đặt vận tốc',
  wave: 'vẫy tay', moveGripper: 'đưa tay tới x, y, z', closeGripper: 'kẹp tay', openGripper: 'mở tay', setJoint: 'xoay khớp',
};
const cm = (meters: number): string => `${num(meters * 100, 0)} cm`;
/** Số đo có một chữ số lẻ. Làm tròn hẳn thì có lúc thành "cách cờ 10 cm" mà vẫn chưa đạt "dưới 10 cm". */
const measuredCm = (meters: number): string => `${num(meters * 100, 1)} cm`;

export const TEXT = {
  editor: 'Chương trình',
  code: 'Code điều khiển robot',
  loadingEditor: 'Đang mở trình soạn code…',
  loadingBlocks: 'Đang mở khung ghép khối…',
  seeCode: 'Xem code của các khối',
  noCode: '// chưa có khối nào',
  messages: 'Tin nhắn từ chương trình',
  times: (n: number) => `${n} lần`,
  stage: 'Mô phỏng',
  robotStage: 'Robot trong mô phỏng',
  turnView: 'Xoay góc nhìn: kéo khối này, hoặc bấm phím mũi tên. Bấm đúp để về góc đầu',
  closer: 'Lại gần',
  farther: 'Lùi ra',
  showRobot: 'Mở rộng khung robot',
  showCode: 'Mở lại khung lập trình',
  loading: (percent: number) => `Đang tải robot, ${percent}%`,
  starting: 'Đang chuẩn bị robot…',
  loadFailed: 'Không tải được robot. Kiểm tra mạng rồi thử lại. Code đang viết vẫn còn.',
  tryAgain: 'Thử lại',
  noWebgl: 'Máy này không mở được khung 3D. Chương trình vẫn chạy và vẫn được chấm.',
  run: 'Chạy',
  running: 'Đang chạy…',
  checking: 'Đang chấm…',
  reset: 'Làm lại',
  stop: 'Dừng',
  speed: 'Tốc độ',
  speedOf: (speed: number) => `${speed}×`,
  seconds: (time: number) => `${time.toFixed(1).replace('.', ',')} giây`,
  fps: (n: number) => `${n} hình/giây`,

  chart: 'Vận tốc tiến (m/s)',
  chartCommand: 'lệnh',
  chartReal: 'robot thật sự đi',
  chartLabel: (seconds: number | null) => (seconds === null ? 'Đồ thị vận tốc, chưa có dữ liệu' : `Đồ thị vận tốc lệnh và vận tốc thật trong ${num(seconds, 0)} giây`),
  wholeSeconds: (seconds: number) => `${num(seconds, 0)} giây`,

  faults: 'Làm khó robot',
  fault: (label: string, value: number) => `${label.charAt(0).toLowerCase()}${label.slice(1)}: ${num(value, 2)}`,
  faultValue: (value: number) => num(value, 2),
  /** SDK nhắc bằng tên lệnh. Bài ghép khối thì học sinh chỉ thấy chữ trên khối. */
  inBlocks: (message: string): string => (message.startsWith('Bài này cần dùng:') ? message.replace(/\w+(?=[,.])/g, (name) => (BLOCK_LABEL[name] ? `"${BLOCK_LABEL[name]}"` : name)) : message),

  submit: 'Nộp bài',
  submitting: 'Đang nộp…',
  submitFailed: 'Chưa nộp được. Kiểm tra mạng rồi bấm Nộp bài lần nữa.',

  remark: {
    goal: (radius: number) => `Mục tiêu: dừng cách cờ dưới ${cm(radius)}`,
    noGoal: 'Đoán xem robot sẽ làm gì, rồi bấm Chạy',
    startNote: 'Bấm Chạy và so hai đường trên đồ thị.',
    noGoalBlocks: 'Kéo khối vào khung, nối lại rồi bấm Chạy',
    startNoteBlocks: 'Kéo khối vào khung, nối lại rồi bấm Chạy.',
    noGoalNoteBlocks: 'Được thử bao nhiêu lần cũng được.',
    running: 'Robot đang chạy',
    runningNote: 'Xem robot có làm đúng chương trình không.',
    checking: 'Đạt rồi, đang thử thêm',
    checkingNote: (done: number, all: number) => `Chạy lại cùng chương trình trong điều kiện khác, lần ${done} trên ${all}.`,
    checkingPlain: 'Đang chấm chương trình',
    checkingPlainNote: 'Chạy lại cùng chương trình khi mọi thứ bình thường.',
    stayedUp: 'Robot không ngã',
    nothingChanged: 'Mọi thứ đang bình thường. Kéo một thanh trượt rồi chạy lại.',
    trying: (faults: string[]) => `Vừa thử ${faults.join('; ')}.`,
    oneAtATime: 'Đổi nhiều thứ cùng lúc thì không biết thứ nào gây ra kết quả. Thử từng thứ một.',
    findEdge: 'Kéo nhẹ lại để tìm chỗ robot bắt đầu ngã.',
    pushMore: 'Kéo mạnh hơn, hoặc đổi sang thứ khác.',
    changed: 'Chương trình đã đổi',
    changedNote: 'Bấm Chạy để xem robot làm gì.',
    atLine: (line: number, message: string) => `Dòng ${line}: ${message}`,
    errorNote: 'Sửa rồi bấm Chạy lại. Robot về chỗ xuất phát.',
    notThere: 'Chưa tới',
    notDone: 'Chưa đạt',
    notYet: 'Chưa đạt. Sửa chương trình rồi chạy lại.',
    deadZone: (command: number) => `Ở cuối đồ thị, lệnh còn khoảng ${num(command, 2)} m/s nhưng robot gần như đứng yên. Đó là vùng chết.`,
    passed: 'Đạt!',
    passedGoal: (meters: number) => `Đạt! Robot dừng cách cờ ${measuredCm(meters)}`,
    allStars: 'Chương trình chạy đúng ở mọi điều kiện của bài.',
    nextStar: (label: string, message: string | null) => `Muốn thêm sao: ${label.charAt(0).toLowerCase()}${label.slice(1)}.${message ? ` Lần thử hỏng: ${message}` : ''}`,
  },

  /** Từng điều kiện sao, dùng ở dải đáy và màn Kết quả. */
  rule: (rule: Lab3dRule, checks: readonly Check[], radius: number | undefined): string => {
    switch (rule.rule) {
      case 'sdkChecks': {
        const back = checks.find((check) => check.kind === 'returnToStart');
        return radius !== undefined ? `Dừng cách cờ dưới ${cm(radius)}` : back ? `Về chỗ xuất phát, lệch dưới ${cm(back.within)}` : 'Làm đúng yêu cầu của bài';
      }
      case 'goalWithin': return `Dừng cách cờ dưới ${cm(rule.meters)}`;
      case 'maxBlocks': return `Dùng tối đa ${rule.blocks} khối`;
      case 'passesWithGoals': return `Vẫn tới khi cờ ở ${rule.goals.length} chỗ khác nhau`;
      case 'passesWithFaults': return rule.faults.delayMs ? `Vẫn đạt khi tín hiệu chậm ${rule.faults.delayMs} ms` : 'Vẫn đạt khi robot bị làm khó';
    }
  },
  measured: (rule: Lab3dRule, value: number | null, passed: boolean): string => {
    if (value === null) return passed ? 'đạt' : 'chưa thử';
    switch (rule.rule) {
      case 'sdkChecks': case 'goalWithin': return measuredCm(value);
      case 'maxBlocks': return `${value} khối`;
      case 'passesWithGoals': return `${value} trên ${rule.goals.length} chỗ`;
      case 'passesWithFaults': return passed ? 'đạt' : 'chưa đạt';
    }
  },
  result: {
    title: 'Robot đã làm được',
    goalTitle: 'Robot đã tới đích',
    closing: 'Robot thật cũng được thử như vậy: đổi chỗ, làm khó, rồi mới tin là chạy được.',
  },

  /** Màn Kiểm định policy. */
  verify: {
    table: 'Kết quả kiểm định',
    pack: 'Policy',
    howTo: (seeds: number, seconds: number | null) => `Mỗi ô là ${seeds} lần đi${seconds === null ? '' : ` ${num(seconds)} giây`} với ${seeds} seed khác nhau. Bấm một ô để xem lại.`,
    cell: (label: string, level: string, survived: number, seeds: number) => `${label} ${level}: ${survived} trên ${seeds} lần không ngã`,
    source: (title: string) => `Policy: ${title}. Số liệu chạy trong mô phỏng, chưa phải kết quả trên robot thật.`,
    fallsFrom: 'Ngã từ mức',
    fallsFromOf: (label: string) => `${label}: ngã từ mức`,
    choose: 'Chọn',
    never: 'Không ngã',
    replays: 'Xem lại',
    stage: 'Robot trong lần chạy đang xem lại',
    loading: 'Đang tải bản xem lại…',
    loadFailed: 'Không tải được bản xem lại. Kiểm tra mạng rồi thử lại.',
    noWebgl: 'Máy này không mở được khung 3D. Bảng số liệu vẫn đủ để trả lời.',
    showing: (label: string, level: string) => `${label}: ${level}`,
    fellAt: (seconds: number) => `Seed 1: Robot bị ngã ở giây ${num(seconds)}.`,
    stayedUp: (seconds: number | null) => (seconds === null ? 'Seed 1: Robot không ngã.' : `Seed 1: Robot đi hết ${num(seconds)} giây, không ngã.`),
    noReplay: 'Ô này không có bản xem lại.',
    again: 'Xem lại',
    no: ['Câu 1 trên 3, cho sao thứ nhất', 'Câu 2 trên 3, cho sao thứ hai', 'Câu 3 trên 3, cho sao thứ ba'],
    weakestNote: 'So xem mỗi điều kiện chịu được mấy mức trước khi ngã.',
    askThresholds: 'Robot bắt đầu ngã từ mức nào?',
    thresholdsNote: 'Ở mỗi hàng, chọn mức đầu tiên mà robot ngã quá nửa số lần.',
    askNote: (v: Voice) => `${v.You} kết luận gì về policy này?`,
    noteNote: 'Nêu ít nhất một số trong bảng. Thầy cô sẽ đọc và chấm câu này.',
    notePlaceholder: 'Policy này yếu nhất khi…',
    next: 'Câu tiếp theo',
    back: 'Quay lại',
    otherPack: (title: string) => `Đang xem: ${title}`,
    otherPackNote: 'Câu hỏi của bài là về policy khác.',
    backToPack: 'Về policy của bài',
    result: {
      found: 'Đã tìm ra điểm yếu của policy',
      notFound: 'Chưa phải điểm yếu nhất',
      weakest: 'Điểm yếu nhất', right: 'Đúng', wrong: 'Chưa đúng',
      thresholds: 'Ngưỡng ngã', rightOf: (right: number, of: number) => `Đúng ${right} trên ${of}`,
      note: 'Kết luận',
      notes: { none: 'Chưa viết', held: 'Cần đủ hai sao trước', waiting: 'Chờ thầy cô chấm', accepted: 'Thầy cô đã duyệt', declined: 'Thầy cô chưa duyệt' },
    },
  },
} as const;

/** Những câu bản tiếng Việt của Blockly chưa dịch mà bài học dùng tới: hướng dẫn khi dùng bàn phím và câu cho trình đọc màn hình. */
export const BLOCKLY_TEXT: Record<string, string> = {
  ARIA_LABEL_TRASH_EMPTY: 'Thùng rác, đang trống',
  ARIA_TYPE_FIELD_DROPDOWN: 'ô chọn', ARIA_TYPE_FIELD_INPUT: 'ô nhập', ARIA_TYPE_FIELD_NUMBER: 'ô số', ARIA_TYPE_FIELD_TEXT_INPUT: 'ô chữ',
  FIELD_LABEL_EDIT_PREFIX: 'Sửa %1', FIELD_LABEL_EMPTY: 'trống', FIELD_LABEL_OPTION_INDEX: 'Lựa chọn %1',
  BLOCK_LABEL_BEGIN_STACK: 'Bắt đầu chuỗi khối', BLOCK_LABEL_CONTAINER: 'khối chứa', BLOCK_LABEL_STACK_BLOCKS: 'chuỗi %1 khối', BLOCK_LABEL_STATEMENT: 'câu lệnh', BLOCK_LABEL_VALUE: 'giá trị',
  INPUT_LABEL_EMPTY: 'Trống', INPUT_LABEL_END_STATEMENT: 'Hết %1', INPUT_LABEL_INDEX: 'ô %1', INPUT_LABEL_CONDITION: 'điều kiện', INPUT_LABEL_LOOP_TIMES: 'số lần lặp', INPUT_LABEL_NUMBER: 'số', INPUT_LABEL_STATEMENT: 'chỗ đặt câu lệnh', INPUT_LABEL_VALUE: 'chỗ đặt giá trị', INPUT_LABEL_VALUE_A: 'giá trị thứ nhất', INPUT_LABEL_VALUE_B: 'giá trị thứ hai',
  CURRENT_BLOCK_ANNOUNCEMENT: 'Khối đang chọn: %1',
  ANNOUNCE_MOVE_AFTER: 'Đặt %1 sau %2.', ANNOUNCE_MOVE_AROUND: 'Đặt %1 bao quanh %2.', ANNOUNCE_MOVE_BEFORE: 'Đặt %1 trước %2.', ANNOUNCE_MOVE_CANCELED: 'Đã hủy di chuyển.', ANNOUNCE_MOVE_INSIDE: 'Đặt %1 vào trong %2.', ANNOUNCE_MOVE_TO: 'Đặt %1 vào %2.', ANNOUNCE_MOVE_WORKSPACE: 'Đặt %1 ở chỗ trống.',
  KEYBOARD_NAV_BLOCK_NAVIGATION_HINT: 'Dùng %1 để đi vào bên trong khối.', KEYBOARD_NAV_WORKSPACE_NAVIGATION_HINT: 'Dùng các phím mũi tên để di chuyển.',
  KEYBOARD_NAV_FLYOUT_LABEL_HINT: 'Dùng các phím mũi tên để chọn khối, hoặc bấm %1 để tới nhóm kế tiếp.',
};
