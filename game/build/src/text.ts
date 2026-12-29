import { COMMON, formatNumber, type Voice } from '../../../apps/web/src/lang/index.ts';
import { type BoardId, liftOf, type Link, MOTOR_OF, MOTORS, SAFE_VOLTS, type Side, type Volts } from './parts.ts';
import { mainOf, type Mistake, type Verdict, type WireKind } from './rules.ts';
import type { Stage } from './workbench.ts';

export interface Fact { name: string; value: string; /** Số kỹ thuật, lớp 5 chưa cần. */ hard?: boolean }
export interface Info { title: string; about: string; facts: Fact[]; tip?: string }

/** clue: gợi ý khi lắp sai chỗ, để học sinh tự tìm ra chứ không chỉ thẳng. */
const LINK: Record<Link, { name: string; about: string; clue: string }> = {
  hip_pitch: { name: 'Hông trước sau', about: 'Nối thân với cả cái chân. Khớp này đưa chân ra trước và ra sau khi bước, nên cần động cơ khỏe nhất.', clue: 'Khối này gắn thẳng vào lỗ tròn bên hông thân.' },
  hip_roll: { name: 'Hông sang bên', about: 'Dạng chân sang hai bên. Nhờ nó robot dồn được người sang một chân để nhấc chân kia lên.', clue: 'Khối này nằm ngoài cùng, ôm lấy khối gắn vào thân.' },
  hip_yaw: { name: 'Đùi', about: 'Xoay cả cái chân để đổi hướng đi. Việc này nhẹ nên dùng động cơ nhỏ nhất.', clue: 'Khối này nằm giữa hông và gối, đầu dưới to tròn.' },
  knee: { name: 'Cẳng chân', about: 'Khớp gối ở đầu trên gập lại khi bước, và nhún xuống khi chân chạm đất.', clue: 'Khối này nằm giữa đùi và bàn chân, hai đầu đều tròn.' },
  ankle: { name: 'Bàn chân', about: 'Chạm đất và đẩy robot đi. Khớp cổ chân nghiêng bàn chân cho vừa với mặt đường.', clue: 'Khối này là phần duy nhất chạm đất.' },
};
const SIDE: Record<Side, string> = { left: 'trái', right: 'phải' };
const linkInfo = (link: Link): Info => {
  const motor = MOTORS[MOTOR_OF[link]];
  return {
    title: LINK[link].name, about: LINK[link].about,
    facts: [
      { name: 'Động cơ kéo khớp', value: motor.name },
      { name: 'Lực xoay lớn nhất', value: `${formatNumber(motor.torque)} N·m`, hard: true },
      { name: 'Động cơ nặng', value: `${motor.weight} g` },
      { name: 'Điện áp', value: `${motor.volts[0]} tới ${motor.volts[1]} V`, hard: true },
      { name: 'Cả robot có', value: `${motor.count} động cơ loại này` },
    ],
    tip: `Động cơ này đủ sức nhấc khoảng ${formatNumber(liftOf(motor))} kg ở đầu một thanh dài 30 cm.`,
  };
};

/** hint: chữ trên chỗ trống, nói việc cần làm chứ không nói tên khối, để học sinh tự đoán. */
const BOARD: Record<BoardId, Info & { short: string; hint: string }> = {
  switch: { short: 'Công tắc', hint: 'Bật và tắt điện', title: 'Công tắc', about: 'Cho điện từ pin chạy vào robot, hoặc ngắt hết điện khi có chuyện.', facts: [{ name: 'Đứng giữa', value: 'pin và mọi thứ khác' }], tip: 'Robot nào cũng cần một chỗ ngắt điện thật nhanh.' },
  buck: { short: 'Mạch hạ áp', hint: 'Giảm điện áp', title: 'Mạch hạ áp', about: 'Đổi điện của pin xuống 12 V cho máy tính. Động cơ cần điện áp cao, máy tính thì không chịu nổi.', facts: [{ name: 'Điện vào', value: '36 V' }, { name: 'Điện ra', value: '12 V' }, { name: 'Dòng điện ra', value: 'tới 3 A', hard: true }] },
  brain: { short: 'Radxa 5B+', hint: 'Bộ não', title: 'Máy tính nhúng Radxa 5B+', about: 'Bộ não của robot. Nó chạy policy: đọc cảm biến rồi quyết định từng khớp phải xoay thế nào, 50 lần mỗi giây.', facts: [{ name: 'Chip', value: 'RK3588', hard: true }, { name: 'Bộ nhớ', value: '8 GB' }, { name: 'Điện vào', value: '12 V' }] },
  imu: { short: 'IMU', hint: 'Đo độ nghiêng', title: 'Cảm biến IMU', about: 'Giống tai trong của người: biết thân đang nghiêng bao nhiêu và quay nhanh cỡ nào, nhờ vậy robot giữ được thăng bằng.', facts: [{ name: 'Loại', value: 'DM-IMU-L1' }, { name: 'Đo', value: 'tới 1000 lần mỗi giây' }, { name: 'Đo được tốc độ quay', value: 'tới 2000 độ mỗi giây', hard: true }, { name: 'Nặng', value: '11,5 g' }], tip: 'Mũi tên in trên mạch chỉ hướng, để người lắp đặt cho đúng chiều.' },
  can: { short: 'USB2CAN', hint: 'Cầu nối tới động cơ', title: 'Mạch USB2CAN', about: 'Cầu nối giữa bộ não và động cơ. Bộ não nói tiếng USB, động cơ nghe tiếng CAN, mạch này dịch qua lại.', facts: [{ name: 'Số cổng CAN', value: '4' }, { name: 'Mỗi cổng nối', value: '2 hoặc 3 động cơ' }] },
  radio: { short: 'USB tay cầm', hint: 'Nghe tay cầm', title: 'Đầu USB nhận tay cầm', about: 'Nhận sóng từ tay cầm rồi báo cho bộ não biết người lái muốn đi đâu.', facts: [{ name: 'Cắm vào', value: 'cổng USB của bộ não' }] },
};
/** Vì sao thiếu khối này thì robot ngã. */
const WHY: Partial<Record<BoardId, string>> = {
  brain: 'Không có bộ não thì không ai ra lệnh cho động cơ.',
  imu: 'Robot không biết mình đang nghiêng bao nhiêu nên không giữ được thăng bằng.',
  can: 'Bộ não ra lệnh mà động cơ không nghe thấy gì.',
  buck: 'Bộ não chưa có điện 12 V để chạy.',
};
const list = (ids: readonly BoardId[]): string => ids.map((id) => BOARD[id].short).join(', ');

export const TEXT = {
  ...COMMON,
  title: 'Tự tay lắp robot',
  exit: 'Thoát',
  steps: ['Lắp vỏ', 'Lắp mạch', 'Pin và bật thử', 'Trang trí'],
  stepsLabel: 'Các bước lắp robot',
  locked: 'chưa mở',
  done: 'đã xong',
  loading: 'Đang dọn bàn lắp ráp…',
  stages: { robot: 'Mang robot và động cơ ra', sim: 'Mở bộ mô phỏng', print: 'Trải bản vẽ', pictures: 'Xếp các khối vào khay', graphics: 'Bật đèn xưởng' } satisfies Record<Stage, string>,
  back: 'Bước trước',
  close: 'Đóng',
  broken: 'Chưa mở được xưởng lắp ráp',
  brokenNote: 'Kiểm tra mạng rồi thử lại.',
  noWebgl: 'Máy này không mở được khung 3D',
  noWebglNote: 'Thử một máy khác, hoặc một trình duyệt mới hơn.',
  retry: 'Thử lại',
  card: 'Thông tin và lựa chọn',
  stage: 'Robot trên giá lắp',

  linkInfo, link: (link: Link): string => LINK[link].name,
  tray: (side: Side) => `Khay chân ${SIDE[side]}`,
  motorShort: (link: Link): string => MOTORS[MOTOR_OF[link]].name.replace('Robstride ', ''),
  battery: 'Pin',
  batteryLater: 'Lắp mạch xong mới mở',
  pick: 'Kéo khối từ khay ra, tự tìm chỗ cho nó',
  attached: (link: Link) => `Đã gắn ${LINK[link].name.toLowerCase()}`,
  floating: (link: Link) => `${LINK[link].name} chưa chạm vào chỗ gắn nào`,
  returned: (link: Link) => `${LINK[link].name} đã về khay`,
  /** Cho trình đọc màn hình và người dùng bàn phím: đang ở chỗ thứ mấy. */
  spot: (link: Link, nth: number, all: number) => `${LINK[link].name}: chỗ gắn ${nth} trên ${all}`,
  onRobot: 'đang ở trên robot',
  check: 'Kiểm tra',
  checkNote: 'Đủ năm khối rồi. Kiểm tra xem đúng chưa',
  mirror: 'Đúng hết rồi! Chân phải lắp y như vậy, robot làm giúp nhé',
  shellDone: 'Đủ hai chân rồi!',
  toBoards: 'Sang lắp mạch',
  blueprint: 'Bản vẽ, nhìn thẳng và nhìn ngang',
  zoom: 'Phóng to bản vẽ',
  faces: { front: 'Nhìn thẳng', side: 'Nhìn ngang' },
  shellWrong: (n: number) => (n === 1 ? 'Còn một khối chưa đúng' : `Còn ${n} khối chưa đúng`),
  shellMissing: (links: readonly Link[]) => `Chưa lắp: ${links.map((link) => LINK[link].name.toLowerCase()).join(', ')}.`,
  shellCode: 'V01',
  mistake: ({ link, why }: Mistake) => `${{ loose: 'Khối này còn lơ lửng, chưa gắn vào đâu.', otherLeg: 'Khối này của chân trái mà đang nằm bên chân phải.', swapped: 'Khối này đang nằm ở chỗ của khối khác.' }[why]} ${why === 'otherLeg' ? 'Robot quay mặt về phía mình, nên chân trái của nó nằm bên phải màn hình.' : LINK[link].clue}`,
  redHint: 'Các khối cần xem lại đang có màu đỏ. Mở bản vẽ ra so nhé.',
  lookAgain: 'Xem lại robot',
  shellIntro: { title: 'MyBipedal còn trên giá', about: 'Robot có thân và hai chân, mỗi chân năm khối. Khối nào cũng có một động cơ lo một khớp. Xem bản vẽ rồi tự tìm chỗ cho từng khối.', facts: [], tip: 'Đây là các khối của chân trái. Robot quay mặt về phía mình, nên chân trái của nó nằm bên phải màn hình.' } as Info,

  shellDoneInfo: { title: 'Đủ hai chân rồi!', about: 'Robot đã có thân, hai chân và mười động cơ. Nhưng chưa có bộ não và chưa có điện nên nó chưa nhúc nhích được.', facts: [], tip: 'Tiếp theo: nối bộ não, cảm biến và nguồn điện lại với nhau.' } as Info,

  board: BOARD,
  boardTray: 'Khay mạch',
  boardTrayEmpty: `Hết rồi, đủ cả ${Object.keys(BOARD).length} khối.`,
  boardPick: 'Kéo từng khối từ khay lên chỗ của nó',
  boardWrong: (id: BoardId) => `Chỗ này cần một khối khác: ${BOARD[id].hint.toLowerCase()}`,
  boardFits: (id: BoardId) => `Đúng chỗ rồi! Đã lắp ${BOARD[id].short}`,
  boardCount: (n: number) => `Đã có ${n} trên ${Object.keys(BOARD).length} khối. Thiếu vẫn thử được`,
  boardOut: (id: BoardId) => `Tháo ${BOARD[id].short}`,
  boardArea: 'Bàn lắp mạch',
  slot: (id: BoardId) => `Chỗ trống: ${BOARD[id].hint}`,
  insert: 'Bỏ mạch vào robot',
  fromBattery: 'Từ pin',
  motors: '10 động cơ',
  wires: { power: 'Dây nguồn', usb: 'Dây USB', can: 'Dây CAN' } satisfies Record<WireKind, string>,
  boardIntro: { title: 'Mạch điện của robot', about: 'Sáu khối mạch nối với nhau thành đường đi của điện và của tín hiệu. Đặt đúng chỗ thì dây tự hiện ra.', facts: [] } as Info,

  chooseBattery: 'Chọn pin nào?',
  chooseBatteryNote: (v: Voice) => `Động cơ của robot chạy được từ ${SAFE_VOLTS[0]} tới ${SAFE_VOLTS[1]} V. ${v.You} chọn pin rồi gạt công tắc.`,
  ready: 'Pin đã vào chỗ',
  readyNote: 'Gạt công tắc để bật thử robot.',
  sliding: 'Đang đưa pin vào',
  slidingNote: 'Pin trượt vào khoang sau lưng robot.',
  dropping: 'Bật điện…',
  droppingNote: 'Giá đỡ lùi ra, robot tự lo lấy thân mình.',
  code: (code: string) => `Lỗi ${code}`,
  missingTitle: 'Còn thiếu',
  keysLabel: 'Phím lái robot',
  keys: { w: 'Tiến', a: 'Rẽ trái', s: 'Lùi', d: 'Rẽ phải' },
  wanted: 'Chỗ sáng cam là chỗ còn thiếu',
  batteries: { 12: 'Nhỏ', 36: 'Vừa', 72: 'To' } satisfies Record<Volts, string>,
  volts: (volts: Volts) => `${volts} V`,
  power: 'Công tắc',
  on: 'Đang bật',
  off: 'Đang tắt',
  lights: { off: 'Chưa có điện', start: 'Đang khởi động', good: 'Có điện, đang chạy', bad: 'Có lỗi' },
  pad: 'Tay cầm',
  padUse: 'Kéo cần gạt, hoặc bấm W A S D',
  boom: 'BÙM!',
  backToBoards: 'Quay lại lắp mạch',
  otherBattery: 'Chọn pin khác',
  finish: 'Sang trang trí robot',
  verdict({ cause, missing }: Verdict, volts: Volts, v: Voice): { title: string; text: string } {
    const short = missing.length ? `Còn thiếu: ${list(missing)}.` : '';
    if (cause === 'ok') return { title: 'Robot đứng vững rồi!', text: `${v.You} vừa tự tay lắp xong một robot. Đẩy cần gạt để robot bước đi.` };
    if (cause === 'noRadio') return { title: 'Đứng vững, mà không nghe lệnh', text: 'Thiếu USB tay cầm nên robot không nhận được tín hiệu từ cần gạt.' };
    if (cause === 'highVolts') return { title: 'Úi, điện áp cao quá!', text: `Pin ${volts} V vượt mức ${SAFE_VOLTS[1]} V mà động cơ chịu được. Thử pin thấp hơn nhé. ${short}`.trim() };
    if (cause === 'lowVolts') return { title: 'Pin yếu quá', text: `Động cơ cần ít nhất ${SAFE_VOLTS[0]} V mới chạy, pin này chỉ có ${volts} V. ${short}`.trim() };
    if (cause === 'noBuck') return { title: 'Úi, cháy máy tính rồi!', text: `Thiếu mạch hạ áp nên ${volts} V chạy thẳng vào bộ não, mà bộ não chỉ cần 12 V. ${short}` };
    if (cause === 'noSwitch') return { title: 'Điện không vào được', text: `Thiếu công tắc nên robot không có điện. ${short}` };
    const first = mainOf(missing);
    return missing.length === 1 ? { title: `Robot thiếu ${BOARD[first].short}`, text: WHY[first]! } : { title: 'Robot còn thiếu vài khối', text: `${WHY[first]!} ${short}` };
  },
} as const;
