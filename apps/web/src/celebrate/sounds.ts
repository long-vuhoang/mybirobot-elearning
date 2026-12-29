/** Âm thanh phản hồi, tạo bằng Web Audio nên không phải tải. Riêng tiếng vỗ tay là bản thu thật, 18 KB, vì tiếng giả lập nghe không ra người vỗ.
 *  Gọi trong lúc xử lý cú bấm, vì trình duyệt chỉ cho phát tiếng khi đó. */

type Draw = (context: BaseAudioContext, start: number, nth: number) => void;

/** Tiếng đang dựng đổ vào đâu. Dựng xong trong một nhịp nên một biến chung là đủ, khỏi truyền qua từng hàm. */
let sink: AudioNode | undefined;

/** Âm lượng tăng tức thì rồi tắt dần. */
function fade(context: BaseAudioContext, start: number, loudness: number, seconds: number, attack = 0.001, out: AudioNode = sink ?? context.destination): GainNode {
  const volume = context.createGain();
  // Mặc định là mở hết cỡ. Không đặt trước thì lọt một mẫu to nhất ngay lúc bắt đầu, nghe thành tiếng lách tách.
  volume.gain.value = 0.0001;
  volume.gain.setValueAtTime(0.0001, start);
  volume.gain.exponentialRampToValueAtTime(loudness, start + attack);
  volume.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  volume.connect(out);
  return volume;
}
function tone(context: BaseAudioContext, start: number, from: number, to: number, loudness: number, seconds: number, type: OscillatorType = 'sine', attack?: number, out?: AudioNode): void {
  const source = context.createOscillator();
  source.type = type;
  source.frequency.value = from;
  if (to !== from) source.frequency.setValueAtTime(from, start).exponentialRampToValueAtTime(to, start + seconds);
  source.connect(fade(context, start, loudness, seconds, attack, out));
  source.start(start);
  source.stop(start + seconds + 0.02);
}
/** Tiếng ồn trắng qua bộ lọc, dùng cho tiếng va chạm. Mẫu ồn cố định, để lần nào cũng kêu giống nhau và to bằng nhau. */
function noise(context: BaseAudioContext, start: number, filter: BiquadFilterType, from: number, to: number, sharpness: number, loudness: number, seconds: number, attack?: number, out?: AudioNode): void {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * seconds), context.sampleRate), samples = buffer.getChannelData(0);
  for (let i = 0, seed = 7; i < samples.length; i++) { seed = (seed * 16807) % 2147483647; samples[i] = (seed / 2147483647) * 2 - 1; }
  const source = context.createBufferSource(), shape = context.createBiquadFilter();
  source.buffer = buffer;
  shape.type = filter;
  shape.Q.value = sharpness;
  shape.frequency.setValueAtTime(from, start);
  if (to !== from) shape.frequency.exponentialRampToValueAtTime(to, start + seconds);
  source.connect(shape).connect(fade(context, start, loudness, seconds, attack, out));
  source.start(start);
}

/** Một nốt chuông ngân. */
function bell(context: BaseAudioContext, start: number, pitch: number, loudness: number, seconds = 0.5): void {
  for (const [overtone, share] of [[1, 1], [2.76, 0.25], [5.4, 0.08]] as const) tone(context, start, pitch * overtone, pitch * overtone, loudness * share, seconds / Math.sqrt(overtone));
}
/** Phòng vang nhẹ, để nhạc không khô. */
function room(context: BaseAudioContext, seconds: number, wet: number): AudioNode {
  const entry = context.createGain(), echo = context.createConvolver(), level = context.createGain(), length = Math.ceil(context.sampleRate * seconds), tail = context.createBuffer(2, length, context.sampleRate);
  for (let side = 0, seed = 31; side < 2; side++) { const samples = tail.getChannelData(side); for (let i = 0; i < length; i++) { seed = (seed * 16807) % 2147483647; samples[i] = ((seed / 2147483647) * 2 - 1) * (1 - i / length) ** 3; } }
  echo.buffer = tail;
  level.gain.value = wet;
  const out = sink ?? context.destination;
  entry.connect(out);
  entry.connect(echo).connect(level).connect(out);
  return entry;
}
/** Mộc cầm chạy một dãy nốt, nốt cuối ngân last giây. */
function marimba(context: BaseAudioContext, start: number, notes: readonly number[], gap: number, loudness: number, last: number): void {
  const out = room(context, 0.5, 0.16);
  notes.forEach((pitch, i) => {
    const at = start + i * gap, seconds = i === notes.length - 1 ? last : 0.36;
    tone(context, at, pitch, pitch, loudness, seconds, 'sine', 0.002, out);
    tone(context, at, pitch * 3.93, pitch * 3.93, loudness * 0.28, seconds * 0.3, 'sine', 0.001, out);
    noise(context, at, 'bandpass', 1800, 1800, 2, loudness * 0.5, 0.012, undefined, out);
  });
}
const G5 = 784, C6 = 1046.5, D6 = 1174.7, E6 = 1318.5, G6 = 1568, A6 = 1760, C7 = 2093;

/** Sao sau sáng lên chậm hơn sao trước chừng này. Hình sao dùng chung số này nên nốt nào cũng trúng lúc sao của nó bật ra. */
export const STAR_GAP_MS = 220;

export const SOUNDS = {
  /** Chọn đáp án: một tiếng "tạch" khẽ. */
  tap(context, start) {
    noise(context, start, 'bandpass', 2400, 2400, 1.2, 0.22, 0.018);
    tone(context, start, 900, 420, 0.07, 0.035, 'triangle');
  },
  /** Bấm Tiếp tục: búng tay nhẹ và trầm, vang rất khẽ. */
  snap(context, start) {
    noise(context, start, 'bandpass', 1050, 1050, 1.6, 0.4, 0.05, 0.003);
    noise(context, start, 'bandpass', 680, 680, 4, 0.55, 0.085, 0.003);
    noise(context, start + 0.006, 'bandpass', 850, 850, 0.8, 0.015, 0.17, 0.004);
  },
  /** Đúng: chuông ngắn. Đúng liền mấy câu thì mỗi lần một giai điệu cao hơn, từ câu thứ tư trở đi giữ bản cao nhất. nth đếm từ 0. */
  chime(context, start, nth) {
    const [gap, notes] = ([[0.12, [C6, E6]], [0.12, [D6, G6]], [0.08, [E6, G6, A6]], [0.06, [C6, E6, G6, C7]]] as const)[Math.min(nth, 3)]!;
    notes.forEach((pitch, i) => bell(context, start + i * gap, pitch, 0.13, 0.36));
  },
  /** Lên hạng: "ting ting", đúng hai nốt của bản đầu tiên. */
  climb(context, start) {
    for (const [at, pitch] of [[0, E6], [0.13, A6]] as const) for (const [overtone, loudness] of [[1, 0.16], [2.76, 0.04]] as const) tone(context, start + at, pitch * overtone, pitch * overtone, loudness, 0.5 / overtone, 'sine', 0.008);
  },
  /** Sai: một tiếng "bụp" mềm, trầm xuống, như bong bóng nhỏ. */
  pop(context, start) {
    tone(context, start, 380, 150, 0.2, 0.13, 'sine', 0.006);
    tone(context, start, 760, 300, 0.035, 0.06, 'sine', 0.004);
  },
  /** XP tăng thêm 1: một quân domino gõ vào quân kế tiếp. Mỗi quân cao thấp hơi khác nhau, nếu không nghe như máy đếm. */
  domino(context, start, nth) {
    const pitch = [1, 1.07, 0.96, 1.03][nth % 4]!;
    noise(context, start, 'bandpass', 2900 * pitch, 2900 * pitch, 2.5, 0.2, 0.012);
    tone(context, start, 1450 * pitch, 1150 * pitch, 0.09, 0.04, 'triangle');
    tone(context, start, 520 * pitch, 430 * pitch, 0.05, 0.03);
  },
  /** Vượt qua một bạn trên bảng xếp hạng: tiếng vút ngắn đi lên, bạn sau cao hơn bạn trước. */
  pass(context, start, nth) {
    const pitch = 1.06 ** Math.min(nth, 12);
    tone(context, start, 392 * pitch, 587 * pitch, 0.11, 0.12, 'triangle', 0.01);
    noise(context, start, 'bandpass', 900 * pitch, 2200 * pitch, 1.2, 0.05, 0.11, 0.03);
  },
  /** Nổ kiểu hoạt hình: "bùm" tròn và trầm, rồi một tiếng lò xo "boing" cho vui, để học sinh cười chứ không giật mình. */
  boom(context, start) {
    noise(context, start, 'lowpass', 900, 90, 0.8, 0.5, 0.42, 0.004);
    tone(context, start, 150, 42, 0.42, 0.4, 'sine', 0.004);
    for (let i = 0; i < 5; i++) tone(context, start + 0.34 + i * 0.085, 300 - i * 22, 470 - i * 34, 0.11 * 0.78 ** i, 0.08, 'triangle', 0.008);
  },
  /** Có nth sao thì nth nốt, đủ ba sao có thêm lấp lánh. */
  stars(context, start, nth) {
    for (let i = 0; i < Math.min(nth, 3); i++) bell(context, start + (i * STAR_GAP_MS) / 1000, [G5, C6, E6][i]!, 0.15, 0.7);
    if (nth >= 3) for (let i = 0; i < 7; i++) tone(context, start + (3 * STAR_GAP_MS) / 1000 + i * 0.05, 2400 + i * 330, 2500 + i * 330, 0.028, 0.18);
  },
  /** Ngọn lửa của chuỗi ngày bùng lên, rồi một hợp âm ấm. */
flame(context, start) {
    noise(context, start, 'lowpass', 320, 1700, 0.7, 0.32, 0.26, 0.05);
    noise(context, start + 0.12, 'bandpass', 900, 500, 0.8, 0.07, 0.7, 0.05);
    [523.25, G5, E6].forEach((pitch, i) => tone(context, start + 0.08 + i * 0.04, pitch, pitch, 0.08, 0.8, 'triangle', 0.02));
  },
  /** Khối vỏ hay mạch khớp vào chỗ: nhựa chạm nhau. */
  shell(context, start) {
    noise(context, start, 'bandpass', 1700, 1300, 1.8, 0.42, 0.03);
    tone(context, start, 420, 260, 0.17, 0.055, 'triangle');
  },
  /** Động cơ vào khớp: kim loại, ngân nhẹ. */
  motor(context, start) {
    noise(context, start, 'bandpass', 2900, 2900, 2.4, 0.32, 0.022);
    for (const [pitch, loudness] of [[1180, 0.07], [1890, 0.05], [3110, 0.03]] as const) tone(context, start + 0.004, pitch, pitch, loudness, 0.3);
    tone(context, start, 170, 110, 0.24, 0.08);
  },
  /** Chọn màu: một giọt nước nhỏ. */
  drop(context, start) {
    tone(context, start, 420, 980, 0.15, 0.075, 'sine', 0.004);
    tone(context, start + 0.05, 980, 760, 0.06, 0.08);
  },
  /** Hai robot trượt ngang đổi chỗ, dài đúng bằng lúc trượt trên màn (SLIDE_MS của scene3d), tới nơi thì dừng êm. */
  slide(context, start) {
    noise(context, start, 'bandpass', 380, 1250, 1.1, 0.17, 0.6, 0.22);
    tone(context, start + 0.58, 190, 130, 0.13, 0.09, 'sine', 0.003);
  },
  /** Một tiếng "ting" trong và ngân. */
  ting(context, start) { bell(context, start, G6, 0.17, 0.75); },
  /** Lưu xong bộ trang trí: lấp lánh. */
  sparkle(context, start) {
    [E6, G6, C7].forEach((pitch, i) => bell(context, start + i * 0.08, pitch, 0.085, 0.55));
    noise(context, start, 'highpass', 5200, 8800, 0.7, 0.03, 0.5, 0.1);
  },
  /** Xong bài: ba nốt mộc cầm trên nền ấm. */
  finish(context, start) {
    marimba(context, start, [C6, E6, G6], 0.11, 0.15, 0.6);
    const out = room(context, 0.6, 0.2);
    for (const pitch of [523.25, 659.25, G5, C6]) { tone(context, start + 0.3, pitch, pitch, 0.035, 1.1, 'sine', 0.06, out); tone(context, start + 0.3, pitch * 1.004, pitch * 1.004, 0.021, 1.1, 'triangle', 0.08, out); }
  },
  /** Nộp bài ôn chương: mộc cầm chạy lên. Tiếng vỗ tay phát kèm, xem reviewSound. */
  rise(context, start) { marimba(context, start, [G5, C6, E6, G6, C7], 0.085, 0.17, 0.75); },
  /** Playground vừa mở: ổ khóa bật ra, rồi lấp lánh. */
  unlock(context, start) {
    noise(context, start, 'bandpass', 2600, 2600, 3, 0.35, 0.02);
    noise(context, start + 0.09, 'bandpass', 1500, 1500, 2.5, 0.45, 0.035);
    tone(context, start + 0.09, 210, 140, 0.2, 0.09);
    for (let i = 0; i < 11; i++) { const pitch = [C6, E6, G6, C7, 2637][i % 5]! * (i > 4 ? 1.5 : 1); tone(context, start + 0.22 + i * 0.055, pitch, pitch, 0.045, 0.4); }
  },
  /** Dán sticker: miết giấy rồi "bụp" êm. */
  sticker(context, start) {
    noise(context, start, 'highpass', 4200, 2600, 0.7, 0.06, 0.09, 0.02);
    tone(context, start + 0.09, 240, 150, 0.3, 0.08, 'sine', 0.002);
  },
  /** Ghi bàn: bóng chạm lưới rồi mộc cầm. */
  goal(context, start) {
    noise(context, start, 'bandpass', 3400, 1500, 0.8, 0.13, 0.22, 0.02);
    marimba(context, start + 0.16, [C6, E6, G6, C7], 0.09, 0.16, 0.7);
  },
  /** Kéo khối lệnh: một nhát "xẹt" như giấy trượt trên bàn. Mỗi nhát cao thấp hơi khác nhau để nghe như giấy thật. */
  scratch(context, start, nth) {
    const pitch = [3100, 3700, 2800, 3400][nth % 4]!;
    noise(context, start, 'bandpass', pitch, pitch * 0.62, 0.9, 0.12, 0.085, 0.018);
    noise(context, start + 0.02, 'highpass', 6200, 5200, 0.7, 0.03, 0.05, 0.01);
  },
  /** Hai khối lệnh khớp vào nhau: "tách" gọn, nốt sau cao hơn nên nghe như đã khóa lại. */
  join(context, start) {
    noise(context, start, 'bandpass', 2100, 2100, 2.2, 0.34, 0.018);
    tone(context, start, 520, 520, 0.13, 0.05, 'triangle', 0.002);
    tone(context, start + 0.045, 780, 780, 0.12, 0.08, 'triangle', 0.002);
  },
  /** Gỡ một khối ra: ngược lại, nốt đi xuống, kèm tiếng giấy bóc. */
  part(context, start) {
    noise(context, start, 'bandpass', 2600, 4200, 1, 0.14, 0.09, 0.02);
    tone(context, start, 640, 400, 0.11, 0.08, 'triangle', 0.003);
  },
  /** Bỏ vào thùng rác: vò giấy, rồi rơi "bộp" xuống đáy. */
  trash(context, start) {
    [0, 0.05, 0.085, 0.14, 0.17, 0.23].forEach((at, i) => noise(context, start + at, 'bandpass', 2300 + (i % 3) * 900, 1700, 1.4, 0.2 - i * 0.018, 0.045, 0.004));
    tone(context, start + 0.31, 170, 88, 0.26, 0.11, 'sine', 0.003);
    noise(context, start + 0.31, 'lowpass', 620, 260, 0.9, 0.2, 0.07);
  },
  /** Đếm ngược. nth là số đang hiện, 0 là xuất phát. */
  count(context, start, nth) {
    if (nth) tone(context, start, 660, 660, 0.13, 0.14, 'triangle', 0.004);
    else for (const pitch of [880, 1320]) tone(context, start, pitch, pitch, 0.12, 0.5, 'triangle', 0.006);
  },
  /** Qua cổng thứ nth liên tiếp: mỗi cổng một nốt cao hơn. */
  gate(context, start, nth) {
    bell(context, start, [C6, D6, E6, G6, A6][Math.min(nth, 4)]!, 0.11, 0.35);
    noise(context, start, 'bandpass', 900, 2600, 1, 0.045, 0.13, 0.04);
  },
  /** Hai chân chạm đất sau cú nhảy: "bịch" trầm và êm. */
  land(context, start) {
    tone(context, start, 130, 58, 0.32, 0.15, 'sine', 0.003);
    noise(context, start, 'lowpass', 700, 200, 0.8, 0.3, 0.1);
  },
  /** Ngã hoặc chưa đạt trong trò chơi: ba nốt trầm xuống, cho vui chứ không trách. */
  oops(context, start) {
    [392, 349.2, 311.1].forEach((pitch, i) => tone(context, start + i * 0.19, pitch, pitch * 0.985, 0.13, i === 2 ? 0.45 : 0.2, 'triangle', 0.02));
  },
} satisfies Record<string, Draw>;

/** Người thật vỗ tay, không có tiếng hú. Cắt từ "Clapping hurray" của starlite, PDSounds, phạm vi công cộng: https://commons.wikimedia.org/wiki/File:Clapping_hurray.ogg */
const APPLAUSE = new URL('./applause.mp3', import.meta.url).href;

// ───────────── Bàn trộn ─────────────
type Name = keyof typeof SOUNDS | 'applause';
/** Tiếng nào nhường tiếng nào. 0: tiếng bấm, tiếng lách tách kêu dồn. 1: báo kết quả một việc. 2: ăn mừng, hoặc màn vừa mở ra. seconds: kêu chừng bao lâu. */
export const MIX: Record<Name, { rank: 0 | 1 | 2; seconds: number }> = {
  tap: { rank: 0, seconds: 0.05 }, snap: { rank: 0, seconds: 0.18 }, domino: { rank: 0, seconds: 0.05 }, drop: { rank: 0, seconds: 0.13 }, sticker: { rank: 0, seconds: 0.18 }, shell: { rank: 0, seconds: 0.06 }, motor: { rank: 0, seconds: 0.3 }, land: { rank: 0, seconds: 0.15 }, slide: { rank: 0, seconds: 0.68 }, scratch: { rank: 0, seconds: 0.09 }, join: { rank: 1, seconds: 0.13 }, part: { rank: 1, seconds: 0.1 }, trash: { rank: 1, seconds: 0.42 },
  chime: { rank: 1, seconds: 0.45 }, pop: { rank: 1, seconds: 0.13 }, pass: { rank: 1, seconds: 0.12 }, stars: { rank: 1, seconds: 1.1 }, sparkle: { rank: 1, seconds: 0.6 }, count: { rank: 1, seconds: 0.4 }, gate: { rank: 1, seconds: 0.35 }, oops: { rank: 1, seconds: 0.8 }, ting: { rank: 1, seconds: 0.6 },
  flame: { rank: 2, seconds: 0.9 }, finish: { rank: 2, seconds: 1.3 }, rise: { rank: 2, seconds: 1.1 }, unlock: { rank: 2, seconds: 1.1 }, goal: { rank: 2, seconds: 1.2 }, boom: { rank: 2, seconds: 0.8 }, climb: { rank: 2, seconds: 0.63 }, applause: { rank: 2, seconds: 2.2 },
};
/** Nhường loa: nhỏ còn chừng này chứ không tắt hẳn, hạ xuống và trả lại từ từ để không nghe thấy chỗ ngắt. */
const DUCKED = 0.22, DUCK_SECONDS = 0.12, BACK_SECONDS = 0.3;
interface Voice { name: Name; rank: number; from: number; until: number; volume: GainNode }
let voices: Voice[] = [];
/** Tiếng mới có làm tiếng cũ nhỏ đi không. Cùng bậc thì tiếng vừa lên được ưu tiên, vì nó đi với thứ đang hiện trên màn. Cùng một tiếng kêu dồn, như domino, thì không nhường nhau. Nhạc bài ôn và tiếng vỗ tay của nó vốn đi thành đôi. */
export const yields = (older: Name, newer: Name): boolean => older !== newer && !(older === 'rise' && newer === 'applause') && MIX[newer].rank > 0 && MIX[newer].rank >= MIX[older].rank;
/** Mở một đường tiếng mới, và hạ những tiếng phải nhường nó. */
function open(context: AudioContext, name: Name, start: number): GainNode {
  const now = context.currentTime, { rank, seconds } = MIX[name], until = start + seconds, volume = context.createGain();
  voices = voices.filter((one) => one.until > now);
  // Đang có tiếng quan trọng hơn thì tiếng mới vào nhỏ sẵn, rồi to dần lên khi tiếng kia dứt.
  const above = voices.filter((one) => one.rank > rank && one.until > start && one.from <= start + 0.05);
  volume.gain.setValueAtTime(above.length ? DUCKED : 1, now);
  if (above.length) { const free = Math.max(...above.map((one) => one.until)); volume.gain.setValueAtTime(DUCKED, free); volume.gain.linearRampToValueAtTime(1, free + BACK_SECONDS); }
  for (const one of voices) {
    if (!yields(one.name, name)) continue;
    const { gain } = one.volume;
    gain.cancelScheduledValues(start);
    gain.setTargetAtTime(DUCKED, start, DUCK_SECONDS / 3);
    if (one.until > until) gain.setTargetAtTime(1, until, BACK_SECONDS / 3);
  }
  volume.connect(context.destination);
  voices.push({ name, rank, from: start, until, volume });
  return volume;
}

let audio: AudioContext | undefined, muted = false, applause: AudioBuffer | undefined, fetching = false;
/** Tắt mọi tiếng, theo cài đặt trong Tài khoản. Cửa vào của web gọi một lần, nên không nơi nào phải tự nhớ hỏi. */
export const muteSounds = (on: boolean): void => { muted = on; };
/** Tải sẵn tiếng vỗ tay từ tiếng đầu tiên của phiên học, để lúc cần là có ngay. Tải hỏng thì lần sau thử lại. */
function warmApplause(context: AudioContext): void {
  if (applause || fetching) return;
  fetching = true;
  fetch(APPLAUSE).then((file) => file.arrayBuffer()).then((bytes) => context.decodeAudioData(bytes)).then((buffer) => { applause = buffer; }, () => undefined).finally(() => { fetching = false; });
}
/** Rút tai nghe hay loa trục trặc thì trình duyệt bỏ luôn đường tiếng này. Quên nó đi để tiếng sau mở đường mới, nếu không web im tới khi tải lại trang. */
function openSpeaker(): AudioContext {
  const context = new AudioContext();
  context.addEventListener('error', () => { if (audio === context) { audio = undefined; voices = []; } });
  return context;
}
function play(name: Exclude<Name, 'applause'>, nth = 0): void {
  if (muted) return;
  try {
    audio ??= openSpeaker();
    if (audio.state === 'suspended') void audio.resume();
    warmApplause(audio);
    sink = open(audio, name, audio.currentTime);
    (SOUNDS[name] as Draw)(audio, audio.currentTime, nth);
  } catch { /* Máy không có loa thì thôi, không ảnh hưởng việc học. */ } finally { sink = undefined; }
}
/** Vỗ tay trong seconds giây rồi nhỏ dần. Chưa tải kịp thì thôi, không vỗ muộn. */
function clap(seconds: number, loudness: number, delay: number): void {
  if (muted || !audio || !applause) return;
  const start = audio.currentTime + delay, source = audio.createBufferSource(), volume = audio.createGain();
  source.buffer = applause;
  volume.gain.setValueAtTime(loudness, start);
  volume.gain.setValueAtTime(loudness, start + seconds * 0.6);
  volume.gain.linearRampToValueAtTime(0.0001, start + seconds);
  source.connect(volume).connect(open(audio, 'applause', start));
  source.start(start, 0, seconds);
}

export const tapSound = (): void => play('tap');
/** Bấm Tiếp tục sang câu sau. */
export const snapSound = (): void => play('snap');
/** Tiếng chuông: trả lời đúng. inRow: trước câu này đã đúng liền mấy câu. */
export const chime = (inRow = 0): void => play('chime', inRow);
/** Lên hạng, cùng lúc pháo giấy bung. */
export const climbSound = (): void => play('climb');
export const finishSound = (): void => play('finish');
/** Nộp bài ôn chương: mộc cầm, rồi vỗ tay khẽ phía sau. Đây là chỗ duy nhất vỗ tay. */
export const reviewSound = (): void => { play('rise'); clap(2.2, 0.6, 0.45); };
export const unlockSound = (): void => play('unlock');
export const stickerSound = (): void => play('sticker');
export const goalSound = (): void => play('goal');
/** Trả lời sai. */
export const popSound = (): void => play('pop');
/** Nổ khi lắp sai điện áp ở phần lắp robot. */
export const boomSound = (): void => play('boom');
/** Quân domino thứ nth. */
export const dominoSound = (nth: number): void => play('domino', nth);
/** Vượt qua bạn thứ nth. */
export const passSound = (nth: number): void => play('pass', nth);
/** Phòng thực hành được n sao. */
export const starSound = (n: number): void => play('stars', n);
export const flameSound = (): void => play('flame');
export const shellSound = (): void => play('shell');
export const motorSound = (): void => play('motor');
export const dropSound = (): void => play('drop');
export const slideSound = (): void => play('slide');
/** Bài học mới sáng lên ở Lộ trình: "ting" một cái. */
export const tingSound = (): void => play('ting');
export const sparkleSound = (): void => play('sparkle');
/** Đếm ngược tới n, 0 là xuất phát. */
export const countSound = (n: number): void => play('count', n);
/** Qua cổng thứ nth liên tiếp, đếm từ 0. */
export const gateSound = (nth: number): void => play('gate', nth);
export const landSound = (): void => play('land');
export const oopsSound = (): void => play('oops');
/** Khối lệnh ở phòng 3D: nhát kéo thứ nth, ghép, tách, bỏ thùng rác. */
export const scratchSound = (nth: number): void => play('scratch', nth);
export const joinSound = (): void => play('join');
export const partSound = (): void => play('part');
export const trashSound = (): void => play('trash');
