import { formatNumber as num, type Voice } from '../lang/index.ts';
import type { Problem } from './reward.ts';

const nm = (value: number): string => `${value.toFixed(2).replace('.', ',')} N·m`;
const PROBLEM: { [R in Problem['reason']]: (detail: string) => string } = {
  syntax: (detail) => `Code viết sai cú pháp: ${detail}`,
  name: (detail) => `Không có gì tên là "${detail}". Kiểm tra lại cách viết tên.`,
  threw: (detail) => `Lỗi trong code: ${detail}`,
  'not-number': () => 'Hàm phải trả về một con số ở mọi trạng thái.',
  stuck: () => 'Hàm phần thưởng chạy mãi không dừng.',
  unloaded: () => 'Không mở được phần huấn luyện. Kiểm tra mạng rồi thử lại.',
};

export const TEXT = {
  stage: 'Con lắc',
  goal: 'Đích',
  stageAt: (degrees: number) => `Con lắc gắn trên động cơ, đang lệch khỏi đỉnh ${num(degrees, 0)}°. Đích là vùng ở trên đỉnh.`,
  trials: '10 lần thử',
  trialsStood: (wins: number) => `10 lần thử: đứng vững ${wins} lần`,
  meanTorque: (value: number) => `Mô-men trung bình ${nm(value)}`,

  panel: 'Phần thưởng',
  panelTitle: { cards: 'Thưởng một sao khi con lắc…', sliders: 'Mỗi bước, con lắc được bao nhiêu điểm?', code: 'Phần thưởng mỗi bước' },
  weights: { up: 'Hướng lên trên', spin: 'Quay nhanh', force: 'Dùng nhiều lực' },
  notCounted: 'không tính',
  bonus: (value: number) => `thưởng ${num(value)}`,
  penalty: (value: number) => `phạt ${num(value)}`,
  code: 'Hàm phần thưởng',
  codeUnits: 'angle: lệch khỏi đỉnh (rad). speed: rad/s. torque: N·m.',
  problem: (problem: Problem) => PROBLEM[problem.reason]('detail' in problem ? problem.detail : ''),

  train: { cards: 'Dạy con lắc', sliders: 'Huấn luyện', code: 'Huấn luyện' },
  training: 'Đang huấn luyện…',
  trainAgain: 'Huấn luyện lại',
  curve: (seeds: number) => `Số lần đứng vững${seeds > 1 ? `, ${seeds} seed` : ''}`,
  curveLabel: (curves: number[][]) => curves.map((curve, i) => `${curves.length > 1 ? `seed ${i + 1}: ` : ''}lần đo gần nhất ${curve.at(-1) ?? 0} trên 10`).join(', '),
  episodes: (n: number) => `${String(n).replace(/\B(?=(\d{3})+$)/g, '.')} lượt tập`,

  stars: (n: number) => `${n} trên 3 sao`,
  submit: 'Nộp bài',
  submitting: 'Đang nộp…',
  submitFailed: 'Chưa nộp được. Kiểm tra mạng rồi bấm Nộp bài lần nữa.',

  /** Dải đáy: tiêu đề và một câu. */
  remark: {
    start: (kid: boolean, { You }: Voice) => [kid ? 'Chọn một phần thưởng' : 'Đặt phần thưởng rồi bấm Huấn luyện', `${You} được thử bao nhiêu lần cũng được.`],
    busy: () => ['Đang học', 'Con lắc thử, nhận thưởng, rồi thử lại.'],
    failed: (problem: Problem) => ['Chưa huấn luyện được', PROBLEM[problem.reason]('detail' in problem ? problem.detail : '')],
    changed: (kid: boolean) => ['Phần thưởng đã đổi', `Bấm ${kid ? 'Dạy con lắc' : 'Huấn luyện lại'} để xem con lắc học được gì.`],
    spinning: (kid: boolean, { you, You }: Voice) => ['Con lắc quay tít, không chịu dừng', kid ? `${You} thưởng cho quay nhanh nên nó cứ quay mãi. ${You} muốn nó làm gì?` : `Nó làm đúng điều được thưởng: quay càng nhanh càng nhiều điểm. Hãy thưởng cho thứ ${you} thật sự muốn.`],
    still: (kid: boolean, { You }: Voice) => ['Con lắc nằm im', kid ? `${You} thưởng cho nằm yên nên nó không thèm nhúc nhích.` : 'Cử động nào cũng bị trừ điểm, nên đứng yên ở dưới là có lợi nhất. Giảm bớt phần phạt.'],
    almost: (wins: number) => [`Mới đứng vững ${wins} trên 10 lần`, 'Con lắc đã lên được gần đỉnh. Tăng phần thưởng hướng lên, hoặc giảm phần phạt.'],
    moreWins: (wins: number, needed: number) => [`Đứng vững ${wins} trên 10 lần`, `Đạt yêu cầu. Muốn thêm sao, cần ít nhất ${needed} lần.`],
    lessTorque: (wins: number, torque: number, limit: number) => [`Đứng vững ${wins} trên 10 lần`, `Còn tốn lực: mô-men trung bình ${nm(torque)}. Sao thứ ba cần không quá ${num(limit)} N·m.`],
    kidDone: ({ you, You }: Voice) => ['Con lắc đứng lên rồi!', `${You} thưởng đúng điều ${you} muốn, nên con lắc học đúng điều đó.`],
    done: (wins: number, seeds: number) => [seeds > 1 ? `Cả ${seeds === 3 ? 'ba' : seeds} lần huấn luyện đều đứng vững từ ${wins} trên 10` : `Đứng vững ${wins} trên 10 lần, lại ít tốn lực`, 'Robot hai chân đứng thẳng cũng giống con lắc này: thưởng thân thẳng, phạt mô-men quá lớn.'],
    worstOf: (seeds: number) => ` Sao tính theo lần kém nhất trong ${seeds === 3 ? 'ba' : seeds} lần huấn luyện.`,
  } satisfies Record<string, (...args: never[]) => string | string[]>,

  /** Màn Kết quả. */
  result: {
    title: 'Con lắc đã đứng vững',
    winsAtLeast: (wins: number) => `Đứng vững ít nhất ${wins} trên 10 lần thử`,
    wins: (wins: number) => `${wins} lần`,
    torqueAtMost: (limit: number) => `Mô-men trung bình không quá ${num(limit)} N·m`,
    torque: nm,
    closing: (kid: boolean) => (kid ? 'Robot hai chân cũng học như vậy: được thưởng khi đứng thẳng, nên nó tập đứng cho thật vững.' : 'Robot hai chân cũng học như vậy: thưởng khi thân thẳng, phạt khi khớp dùng quá nhiều mô-men.'),
  },
} as const;
