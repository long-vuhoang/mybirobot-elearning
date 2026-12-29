/** Âm thanh phản hồi trong bài, tạo bằng Web Audio nên không phải tải tệp nào.
 *  Gọi trong lúc xử lý cú bấm, vì trình duyệt chỉ cho phát tiếng khi đó. */

type Draw = (context: BaseAudioContext, start: number, nth: number) => void;

/** Âm lượng tăng tức thì rồi tắt dần. */
function fade(context: BaseAudioContext, start: number, loudness: number, seconds: number, attack = 0.001): GainNode {
  const volume = context.createGain();
  // Mặc định là mở hết cỡ. Không đặt trước thì lọt một mẫu to nhất ngay lúc bắt đầu, nghe thành tiếng lách tách.
  volume.gain.value = 0.0001;
  volume.gain.setValueAtTime(0.0001, start);
  volume.gain.exponentialRampToValueAtTime(loudness, start + attack);
  volume.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  volume.connect(context.destination);
  return volume;
}
function tone(context: BaseAudioContext, start: number, from: number, to: number, loudness: number, seconds: number, type: OscillatorType = 'sine', attack?: number): void {
  const source = context.createOscillator();
  source.type = type;
  source.frequency.value = from;
  if (to !== from) source.frequency.setValueAtTime(from, start).exponentialRampToValueAtTime(to, start + seconds);
  source.connect(fade(context, start, loudness, seconds, attack));
  source.start(start);
  source.stop(start + seconds + 0.02);
}
/** Tiếng ồn trắng qua bộ lọc, dùng cho tiếng va chạm. Mẫu ồn cố định, để lần nào cũng kêu giống nhau và to bằng nhau. */
function noise(context: BaseAudioContext, start: number, filter: BiquadFilterType, from: number, to: number, sharpness: number, loudness: number, seconds: number, attack?: number): void {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * seconds), context.sampleRate), samples = buffer.getChannelData(0);
  for (let i = 0, seed = 7; i < samples.length; i++) { seed = (seed * 16807) % 2147483647; samples[i] = (seed / 2147483647) * 2 - 1; }
  const source = context.createBufferSource(), shape = context.createBiquadFilter();
  source.buffer = buffer;
  shape.type = filter;
  shape.Q.value = sharpness;
  shape.frequency.setValueAtTime(from, start);
  if (to !== from) shape.frequency.exponentialRampToValueAtTime(to, start + seconds);
  source.connect(shape).connect(fade(context, start, loudness, seconds, attack));
  source.start(start);
}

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
  /** Đúng: hai nốt chuông ngắn. */
  chime(context, start) {
    for (const [at, frequency] of [[0, 1318.5], [0.13, 1760]] as const) for (const [overtone, loudness] of [[1, 0.16], [2.76, 0.04]] as const) tone(context, start + at, frequency * overtone, frequency * overtone, loudness, 0.5 / overtone, 'sine', 0.008);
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
} satisfies Record<string, Draw>;

let audio: AudioContext | undefined;
function play(sound: keyof typeof SOUNDS, nth = 0): void {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
    (SOUNDS[sound] as Draw)(audio, audio.currentTime, nth);
  } catch { /* Máy không có loa thì thôi, không ảnh hưởng việc học. */ }
}

export const tapSound = (): void => play('tap');
/** Bấm Tiếp tục sang câu sau. */
export const snapSound = (): void => play('snap');
/** Tiếng ting ting: trả lời đúng, hoặc có sao ở phòng thực hành. */
export const chime = (): void => play('chime');
/** Trả lời sai. */
export const popSound = (): void => play('pop');
/** Nổ khi lắp sai điện áp ở phần lắp robot. */
export const boomSound = (): void => play('boom');
/** Quân domino thứ nth. */
export const dominoSound = (nth: number): void => play('domino', nth);
/** Vượt qua bạn thứ nth. */
export const passSound = (nth: number): void => play('pass', nth);
