import { formatNumber as num, type Voice } from '../lang/index.ts';
import type { Problem } from './draft.ts';

const nm = (value: number): string => `${value.toFixed(2).replace('.', ',')} N·m`;
const thousands = (n: number): string => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
const PROBLEM: { [R in Problem['reason']]: (detail: string) => string } = {
  syntax: (detail) => `Code viết sai cú pháp: ${detail}`,
  name: (detail) => `Không có gì tên là "${detail}". Kiểm tra lại cách viết tên.`,
  threw: (detail) => `Lỗi trong code: ${detail}`,
  'not-number': () => 'Hàm phải trả về một con số ở mọi trạng thái.',
  stuck: () => 'Hàm phần thưởng chạy mãi không dừng.',
  strange: () => 'Code gửi ra dữ liệu lạ, không phải kết quả huấn luyện. Bỏ lệnh postMessage đi rồi thử lại.',
  unloaded: () => 'Không mở được phần huấn luyện. Kiểm tra mạng rồi thử lại.',
};

export const TEXT = {
  stage: { pendulum: 'Con lắc', cartpole: 'Con lắc trên xe' },
  goal: { pendulum: 'Đích: thanh dựng thẳng lên', cartpole: 'Đích: gậy đứng, xe không ra khỏi ray' },
  stageAt: (degrees: number) => `Con lắc gắn trên động cơ, đang lệch khỏi đỉnh ${num(degrees, 0)}°.`,
  cartAt: (position: number, degrees: number) => `Gậy đứng trên xe, đang nghiêng ${num(degrees, 0)}°. Xe cách giữa ray ${num(position)} mét.`,
  playing: (games: number) => `Chơi thử sau ${thousands(games)} ván, nhanh 10 lần`,
  trials: '10 lần thử',
  trialsStood: (wins: number) => `10 lần thử: đứng vững ${wins} lần`,
  trialsHeld: (steps: number) => `10 lần thử: giữ được trung bình ${num(steps, 0)} trên 500 bước`,
  meanTorque: (value: number) => `Mô-men trung bình ${nm(value)}`,

  panel: 'Phần thưởng',
  panelTitle: { cards: 'Thưởng một sao khi con lắc…', sliders: 'Mỗi bước, con lắc được bao nhiêu điểm?', code: 'Phần thưởng mỗi bước' },
  weights: { up: 'Hướng lên trên', spin: 'Quay nhanh', force: 'Dùng nhiều lực' },
  notCounted: 'không tính',
  bonus: (value: number) => `thưởng ${num(value)}`,
  penalty: (value: number) => `phạt ${num(value)}`,
  code: 'Hàm phần thưởng',
  codeUnits: { pendulum: 'angle: lệch khỏi đỉnh (rad). speed: rad/s. torque: N·m.', cartpole: 'position: m. speed: m/s. angle: rad. spin: rad/s. force: N.' },
  network: 'Mạng nơ-ron',
  knobs: { hidden: 'Số nơ-ron', learningRate: 'Tốc độ học', games: 'Số ván tập' },
  knobValue: (value: number) => num(value, 4),
  problem: (problem: Problem) => PROBLEM[problem.reason]('detail' in problem ? problem.detail : ''),

  train: { cards: 'Dạy con lắc', sliders: 'Huấn luyện', code: 'Huấn luyện' },
  training: 'Đang huấn luyện…',
  trainAgain: 'Huấn luyện lại',
  stop: 'Dừng',
  curve: { pendulum: 'Số lần đứng vững', cartpole: 'Số bước giữ được' },
  loss: 'Sai số (loss)',
  lossLabel: (values: number[]) => (values.length ? `Đường sai số của mạng: đợt đầu ${num(values[0]!, 4)}, đợt gần nhất ${num(values.at(-1)!, 4)}` : 'Đường sai số của mạng, chưa có dữ liệu'),
  curveLabel: (curves: number[][], most: number) => curves.map((curve, i) => `${curves.length > 1 ? `seed ${i + 1}: ` : ''}lần đo gần nhất ${num(curve.at(-1) ?? 0, 0)} trên ${most}`).join(', '),
  games: (n: number) => `${thousands(n)} ván`,
  seeds: (n: number) => `${n} seed`,

  stars: (n: number) => `${n} trên 3 sao`,
  submit: 'Nộp bài',
  submitting: 'Đang nộp…',
  submitFailed: 'Chưa nộp được. Kiểm tra mạng rồi bấm Nộp bài lần nữa.',

  /** Dải đáy: tiêu đề và một câu. */
  remark: {
    start: (kid: boolean, { You }: Voice) => [kid ? 'Chọn một phần thưởng' : 'Đặt phần thưởng rồi bấm Huấn luyện', `${You} được thử bao nhiêu lần cũng được.`],
    busy: (cart: boolean) => ['Đang học', `${cart ? 'Xe' : 'Con lắc'} thử, nhận thưởng, rồi thử lại. Hình bên trên là các lần chơi thử, giỏi dần lên.`],
    failed: (problem: Problem) => ['Chưa huấn luyện được', PROBLEM[problem.reason]('detail' in problem ? problem.detail : '')],
    changed: (kid: boolean, what: 'reward' | 'network') => [what === 'reward' ? 'Phần thưởng đã đổi' : 'Mạng nơ-ron đã đổi', `Bấm ${kid ? 'Dạy con lắc' : 'Huấn luyện'} để xem lần này học được gì.`],
    spinning: (kid: boolean, { you, You }: Voice) => ['Con lắc quay tít, không chịu dừng', kid ? `${You} thưởng cho quay nhanh nên nó cứ quay mãi. ${You} muốn nó làm gì?` : `Nó làm đúng điều được thưởng: quay càng nhanh càng nhiều điểm. Hãy thưởng cho thứ ${you} thật sự muốn.`],
    still: (kid: boolean, { You }: Voice) => ['Con lắc nằm im', kid ? `${You} thưởng cho nằm yên nên nó không thèm nhúc nhích.` : 'Cử động nào cũng bị trừ điểm, nên đứng yên ở dưới là có lợi nhất. Giảm bớt phần phạt.'],
    almost: (wins: number) => [`Mới đứng vững ${wins} trên 10 lần`, 'Con lắc đã lên được gần đỉnh. Tăng phần thưởng hướng lên, hoặc giảm phần phạt.'],
    moreWins: (wins: number, needed: number) => [`Đứng vững ${wins} trên 10 lần`, `Đạt yêu cầu. Muốn thêm sao, cần ít nhất ${needed} lần.`],
    lessTorque: (wins: number, torque: number, limit: number) => [`Đứng vững ${wins} trên 10 lần`, `Còn tốn lực: mô-men trung bình ${nm(torque)}. Sao thứ ba cần không quá ${num(limit)} N·m.`],
    kidDone: ({ you, You }: Voice) => ['Con lắc đứng lên rồi!', `${You} thưởng đúng điều ${you} muốn, nên con lắc học đúng điều đó.`],
    done: (wins: number, seeds: number) => [seeds > 1 ? `Cả ${seeds === 3 ? 'ba' : seeds} lần huấn luyện đều đứng vững từ ${wins} trên 10` : `Đứng vững ${wins} trên 10 lần, lại ít tốn lực`, 'Robot hai chân đứng thẳng cũng giống con lắc này: thưởng thân thẳng, phạt mô-men quá lớn.'],
    worstOf: (seeds: number) => ` Sao tính theo lần kém nhất trong ${seeds === 3 ? 'ba' : seeds} lần huấn luyện.`,
  } satisfies Record<string, (...args: never[]) => string | string[]>,

  /** Dải đáy của bài con lắc trên xe. */
  cart: {
    fell: (steps: number, needed: number) => [`Gậy đổ sau trung bình ${num(steps, 0)} bước`, `Một ván dài nhất 500 bước, sao đầu tiên cần từ ${needed}. Thử thêm nơ-ron, thêm ván tập, hoặc xem lại phần thưởng.`],
    moreSteps: (steps: number, needed: number) => [`Giữ được trung bình ${num(steps, 0)} trên 500 bước`, `Đạt yêu cầu. Muốn thêm sao, cần trung bình từ ${needed} bước.`],
    everySeed: (steps: number, least: number, needed: number) => [`Giữ được trung bình ${num(steps, 0)} trên 500 bước`, `Seed kém nhất mới được ${num(least, 0)} bước. Sao thứ ba cần seed nào cũng từ ${needed} bước, để chắc là không nhờ may.`],
    done: (least: number, seeds: number) => [`Cả ${seeds === 3 ? 'ba' : seeds} seed đều giữ được gậy từ ${num(least, 0)} bước`, 'Robot hai chân cũng vậy: luyện lại với seed khác mà vẫn đứng được thì mới đáng tin.'],
  } satisfies Record<string, (...args: never[]) => readonly [string, string]>,

  /** Màn Kết quả. */
  result: {
    title: 'Con lắc đã đứng vững',
    cartTitle: 'Xe đã giữ được gậy',
    stepsAtLeast: (steps: number, everySeed = false) => (everySeed ? `Seed nào cũng giữ từ ${steps} bước` : `Giữ gậy trung bình từ ${steps} bước`),
    steps: (steps: number) => `${num(steps, 0)} bước`,
    cartClosing: 'Robot hai chân cũng phải bước tới lui để thân không đổ, giống chiếc xe này.',
    winsAtLeast: (wins: number) => `Đứng vững ít nhất ${wins} trên 10 lần thử`,
    wins: (wins: number) => `${wins} lần`,
    torqueAtMost: (limit: number) => `Mô-men trung bình không quá ${num(limit)} N·m`,
    torque: nm,
    closing: (kid: boolean) => (kid ? 'Robot hai chân cũng học như vậy: được thưởng khi đứng thẳng, nên nó tập đứng cho thật vững.' : 'Robot hai chân cũng học như vậy: thưởng khi thân thẳng, phạt khi khớp dùng quá nhiều mô-men.'),
  },
} as const;
