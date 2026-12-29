import { COMMON, formatNumber, type Voice } from '../../../apps/web/src/lang/index.ts';
import { type BoardId, isMotor, kindOf, liftOf, type Link, type MotorKind, MOTOR_OF, MOTORS, type Piece, SAFE_VOLTS, type Side, type Volts } from './parts.ts';
import { mainOf, type Mistake, type Verdict, type WireKind } from './rules.ts';
import type { Stage } from './workbench.ts';

export interface Fact { name: string; value: string; /** Số kỹ thuật, lớp 5 chưa cần. */ hard?: boolean }
export interface Info { title: string; about: string; facts: Fact[]; tip?: string }

/** clue: gợi ý khi lắp sai chỗ, để học sinh tự tìm ra chứ không chỉ thẳng. joint: khớp mà động cơ của khối này xoay. */
const LINK: Record<Link, { name: string; about: string; clue: string; joint: string }> = {
  hip_pitch: { name: 'Hông trước sau', joint: 'khớp hông trước sau', about: 'Nối thân với cả cái chân. Khớp này đưa cả chân ra trước và ra sau khi bước, nên cần loại động cơ khỏe nhất.', clue: 'Khối này gắn thẳng vào lỗ tròn bên hông thân.' },
  hip_roll: { name: 'Hông sang bên', joint: 'khớp hông sang bên', about: 'Dạng cả chân sang hai bên, và giữ cho robot khỏi đổ khi đứng một chân. Việc này cũng cần loại động cơ khỏe nhất.', clue: 'Khối này nằm ngoài cùng, ôm lấy khối gắn vào thân.' },
  hip_yaw: { name: 'Đùi', joint: 'khớp xoay đùi', about: 'Xoay cái chân để đổi hướng đi. Việc này nhẹ, nên chỉ cần loại động cơ nhỏ nhất.', clue: 'Khối này nằm giữa hông và gối, đầu dưới to tròn.' },
  knee: { name: 'Cẳng chân', joint: 'khớp gối', about: 'Mang hai động cơ ở hai đầu: đầu trên gập gối, đầu dưới gập cổ chân. Cả hai khớp cần loại động cơ khỏe vừa.', clue: 'Khối này nằm giữa đùi và bàn chân, hai đầu đều tròn.' },
  ankle: { name: 'Bàn chân', joint: 'khớp cổ chân', about: 'Chạm đất và đẩy robot đi. Khớp cổ chân nghiêng bàn chân cho vừa với mặt đường, cần loại động cơ khỏe vừa.', clue: 'Khối này là phần duy nhất chạm đất.' },
};
const SIDE: Record<Side, string> = { left: 'trái', right: 'phải' };
/** Khớp cần động cơ cỡ nào. Không nói tên loại, để học sinh tự so rồi chọn. */
const NEED: Record<MotorKind, string> = { rs02: 'khỏe nhất', rs00: 'khỏe vừa', rs05: 'nhỏ nhẹ' };
const linkInfo = (link: Link): Info => ({ title: LINK[link].name, about: LINK[link].about, facts: [{ name: 'Khớp', value: LINK[link].joint.replace('khớp ', '') }, { name: 'Cần động cơ', value: NEED[MOTOR_OF[link]] }, { name: 'Làm bằng', value: 'nhựa ABS, in 3D' }] });
const MOTOR_ABOUT: Record<MotorKind, string> = {
  rs02: 'To, dẹt và khỏe nhất trong ba loại. Hợp với khớp phải nhấc hoặc giữ cả cái chân.',
  rs00: 'Cỡ vừa. Đủ sức gập chân và đẩy đất, mà không nặng chân quá.',
  rs05: 'Nhỏ và nhẹ nhất. Hợp với khớp chỉ cần xoay, không phải nhấc gì nặng.',
};
const motorInfo = (kind: MotorKind): Info => {
  const motor = MOTORS[kind];
  return {
    title: `Động cơ ${motor.name.replace('Robstride ', '')}`, about: MOTOR_ABOUT[kind],
    facts: [
      { name: 'Lực xoay lớn nhất', value: `${formatNumber(motor.torque)} N·m`, hard: true },
      { name: 'Nặng', value: `${motor.weight} g` },
      { name: 'Cỡ', value: `rộng ${motor.size[0]} mm, dày ${motor.size[1]} mm` },
      { name: 'Điện áp', value: `${motor.volts[0]} tới ${motor.volts[1]} V`, hard: true },
      { name: 'Cả robot có', value: `${motor.count} cái` },
    ],
    tip: `Động cơ này đủ sức nhấc khoảng ${formatNumber(liftOf(motor))} kg ở đầu một thanh dài 30 cm.`,
  };
};
/** Viết thường chữ đầu để đặt giữa câu, tên loại động cơ giữ nguyên. */
const low = (name: string): string => name.charAt(0).toLowerCase() + name.slice(1);
const nameOf = (piece: Piece): string => (isMotor(piece) ? `Động cơ ${MOTORS[kindOf(piece)].name.replace('Robstride ', '')}` : LINK[piece].name);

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
  /** Nút mở thẻ thông tin trên điện thoại. */
  about: (piece: Piece | null): string => (piece ? TEXT.piece(piece) : 'Cách lắp'),
  drive: 'Lái thử',
  broken: 'Chưa mở được xưởng lắp ráp',
  /** Hết bộ nhớ mà bảo kiểm tra mạng thì không ai tìm ra lỗi. */
  brokenNote: (cause: string) => (/memory/i.test(cause) ? 'Máy đang thiếu bộ nhớ. Đóng bớt ứng dụng và thẻ khác rồi thử lại.' : 'Kiểm tra mạng rồi thử lại.'),
  cause: (cause: string) => `Mã lỗi: ${cause.slice(0, 160)}`,
  noWebgl: 'Máy này không mở được khung 3D',
  noWebglNote: 'Thử một máy khác, hoặc một trình duyệt mới hơn.',
  retry: 'Thử lại',
  card: 'Thông tin và lựa chọn',
  stage: 'Robot trên giá lắp',

  info: (piece: Piece): Info => (isMotor(piece) ? motorInfo(kindOf(piece)) : linkInfo(piece)),
  piece: nameOf,
  motors3: 'Động cơ',
  shells: 'Khối vỏ',
  motorShort: (kind: MotorKind): string => MOTORS[kind].name.replace('Robstride ', ''),
  left: (n: number) => (n ? `còn ${n}` : 'hết'),
  need: (link: Link): string => `Động cơ ${NEED[MOTOR_OF[link]]}`,
  motorKeys: 'Enter để lấy ra, mũi tên xuống để sang chỗ khác. Hết thì Enter trả cả về khay',
  tray: (side: Side) => `Khay chân ${SIDE[side]}`,
battery: 'Pin',
  pick: 'Kéo động cơ và khối vỏ từ khay ra, tự tìm chỗ',
  attached: (piece: Piece) => `Đã gắn ${low(nameOf(piece))}`,
  floating: (piece: Piece) => `${nameOf(piece)} chưa chạm vào chỗ gắn nào`,
  returnedAll: (kind: MotorKind) => `Các động cơ ${MOTORS[kind].name.replace('Robstride ', '')} đã về khay`,
  returned: (piece: Piece) => `${nameOf(piece)} đã về khay`,
  /** Cho trình đọc màn hình và người dùng bàn phím: đang ở chỗ thứ mấy. */
  spot: (piece: Piece, nth: number, all: number) => `${nameOf(piece)}: chỗ gắn ${nth} trên ${all}`,
  onRobot: 'đang ở trên robot',
  check: 'Kiểm tra',
  checkNote: 'Đủ mười mảnh rồi. Kiểm tra xem đúng chưa',
  mirror: 'Đúng hết rồi! Chân phải lắp y như vậy, robot làm giúp nhé',
  shellDone: 'Đủ hai chân rồi!',
  toBoards: 'Sang lắp mạch',
  blueprint: 'Bản vẽ, nhìn thẳng và nhìn ngang',
  zoom: 'Phóng to bản vẽ',
  faces: { front: 'Nhìn thẳng', side: 'Nhìn ngang' },
  shellWrong: (n: number) => (n === 1 ? 'Còn một mảnh chưa đúng' : `Còn ${n} mảnh chưa đúng`),
  shellMissing: (pieces: readonly Piece[]) => `Chưa lắp: ${pieces.map((piece) => low(nameOf(piece))).join(', ')}.`,
  shellMore: (n: number) => `và ${n} mảnh nữa`,
  shellCode: 'V01',
  mistake({ piece, why, at }: Mistake): string {
    const joint = at && LINK[at].joint;
    if (why === 'loose') return `Mảnh này còn lơ lửng, chưa gắn vào đâu.${isMotor(piece) ? '' : ` ${LINK[piece].clue}`}`;
    if (why === 'otherLeg') return 'Mảnh này của chân trái mà đang nằm bên chân phải. Robot quay mặt về phía mình, nên chân trái của nó nằm bên phải màn hình.';
    if (why === 'weak') return `Đang ở ${joint}. Khớp này nặng việc, động cơ này không đủ khỏe.`;
    if (why === 'strong') return `Đang ở ${joint}. Khớp này không cần khỏe tới vậy, gắn vào chỉ thêm to và nặng.`;
    return `Khối này đang nằm ở chỗ của khối khác. ${isMotor(piece) ? '' : LINK[piece].clue}`;
  },
  redHint: 'Các mảnh cần xem lại đang có màu đỏ. Mở bản vẽ ra so nhé.',
  lookAgain: 'Xem lại robot',
  shellIntro: { title: 'MyBipedal còn trên giá', about: 'Robot có thân và hai chân, mỗi chân năm khớp. Khớp nào cũng cần một động cơ và một khối vỏ. Bấm vào từng mảnh để đọc xem nó hợp với chỗ nào.', facts: [], tip: 'Đây là các mảnh của chân trái. Robot quay mặt về phía mình, nên chân trái của nó nằm bên phải màn hình.' } as Info,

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
  /** Chỉ pin 36 V là pin thật của robot, hai loại kia để thử cho biết. */
  readyNote: (volts: Volts) => `${volts === 36 ? 'Pin lithium-ion 36 V, 5 Ah. ' : ''}Gạt công tắc để bật thử robot.`,
  sliding: 'Đang đưa pin vào',
  slidingNote: 'Pin trượt vào khoang sau lưng robot.',
  dropping: 'Bật điện…',
  droppingNote: 'Giá đỡ lùi ra, robot tự lo lấy thân mình.',
  code: (code: string) => `Lỗi ${code}`,
  missingTitle: 'Còn thiếu',
  keysLabel: 'Phím lái robot',
  keys: { q: 'Ngang trái', w: 'Tiến', e: 'Ngang phải', a: 'Rẽ trái', s: 'Lùi', d: 'Rẽ phải' },
  spare: (button: string) => `Nút ${button} để dành, chưa dùng`,
  wanted: 'Chỗ sáng cam là chỗ còn thiếu',
  batteries: { 12: 'Nhỏ', 36: 'Vừa', 72: 'To' } satisfies Record<Volts, string>,
  volts: (volts: Volts) => `${volts} V`,
  power: 'Công tắc',
  on: 'Đang bật',
  off: 'Đang tắt',
  lights: { off: 'Chưa có điện', start: 'Đang khởi động', good: 'Có điện, đang chạy', bad: 'Có lỗi' },
  pad: 'Tay cầm',
  keyboard: 'Bàn phím',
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
