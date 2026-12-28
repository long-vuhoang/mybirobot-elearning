import type { Lab3dRule } from 'contracts';
import type { Check } from 'lessons';
import { formatNumber as num } from '../lang/index.ts';

const cm = (meters: number): string => `${num(meters * 100, 0)} cm`;

export const TEXT = {
  editor: 'Chương trình',
  code: 'Code điều khiển robot',
  loadingEditor: 'Đang mở trình soạn code…',
  messages: 'Tin nhắn từ chương trình',
  times: (n: number) => `${n} lần`,
  stage: 'Mô phỏng',
  robotStage: 'Robot trong mô phỏng, kéo để xoay góc nhìn',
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

  submit: 'Nộp bài',
  submitting: 'Đang nộp…',
  submitFailed: 'Chưa nộp được. Kiểm tra mạng rồi bấm Nộp bài lần nữa.',

  remark: {
    goal: (radius: number) => `Mục tiêu: dừng cách cờ dưới ${cm(radius)}`,
    noGoal: 'Đoán xem robot sẽ làm gì, rồi bấm Chạy',
    startNote: 'Bấm Chạy và so hai đường trên đồ thị.',
    running: 'Robot đang chạy',
    runningNote: 'Xem robot có làm đúng điều mình viết không.',
    checking: 'Đạt rồi, đang thử thêm',
    checkingNote: (done: number, all: number) => `Chạy lại cùng chương trình trong điều kiện khác, lần ${done} trên ${all}.`,
    changed: 'Chương trình đã đổi',
    changedNote: 'Bấm Chạy để xem robot làm gì.',
    atLine: (line: number, message: string) => `Dòng ${line}: ${message}`,
    errorNote: 'Sửa rồi bấm Chạy lại. Robot về chỗ xuất phát.',
    notYet: 'Chưa đạt. Sửa chương trình rồi chạy lại.',
    deadZone: (command: number) => `Ở cuối đồ thị, lệnh còn khoảng ${num(command, 2)} m/s nhưng robot gần như đứng yên. Đó là vùng chết.`,
    passed: 'Đạt!',
    passedGoal: (meters: number) => `Đạt! Robot dừng cách cờ ${cm(meters)}`,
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
      case 'sdkChecks': case 'goalWithin': return cm(value);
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
} as const;
