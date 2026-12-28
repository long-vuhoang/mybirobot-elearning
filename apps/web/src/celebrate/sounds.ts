/** Âm thanh phản hồi trong bài, tạo bằng Web Audio nên không phải tải tệp nào.
 *  Gọi trong lúc xử lý cú bấm, vì trình duyệt chỉ cho phát tiếng khi đó. */

type Draw = (context: BaseAudioContext, start: number) => void;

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

/** Phản hồi đúng, sai tới sau tiếng búng tay một chút, để nghe ra hai tiếng riêng. */
const AFTER_SNAP = 0.14;

export const SOUNDS = {
  /** Chọn đáp án: một tiếng "tạch" khẽ. */
  tap(context, start) {
    noise(context, start, 'bandpass', 2400, 2400, 1.2, 0.22, 0.018);
    tone(context, start, 900, 420, 0.07, 0.035, 'triangle');
  },
  /** Bấm Kiểm tra: búng tay. Ngón tay trượt rất khẽ, bật "tách" một cái, rồi vang ngắn trong lòng bàn tay. */
  snap(context, start) {
    const hit = start + 0.016;
    noise(context, start, 'highpass', 3000, 3000, 0.7, 0.015, 0.02, 0.014);
    noise(context, hit, 'highpass', 5200, 5200, 0.7, 0.05, 0.008);
    noise(context, hit, 'bandpass', 2100, 2100, 1.8, 0.9, 0.05);
    noise(context, hit, 'bandpass', 1300, 1300, 4, 0.8, 0.08);
    noise(context, hit + 0.006, 'bandpass', 1700, 1700, 0.8, 0.03, 0.17);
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
} satisfies Record<string, Draw>;

let audio: AudioContext | undefined;
function play(sound: keyof typeof SOUNDS, delay = 0): void {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
    SOUNDS[sound](audio, audio.currentTime + delay);
  } catch { /* Máy không có loa thì thôi, không ảnh hưởng việc học. */ }
}

export const tapSound = (): void => play('tap');
/** Tiếng ting ting khi có sao ở phòng thực hành. */
export const chime = (): void => play('chime');
/** Bấm Kiểm tra: tiếng búng tay, rồi tiếng đúng hoặc sai. */
export function checkSound(correct: boolean): void { play('snap'); play(correct ? 'chime' : 'pop', AFTER_SNAP); }
