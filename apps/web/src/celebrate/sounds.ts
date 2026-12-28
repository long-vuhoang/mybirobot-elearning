/** Âm thanh phản hồi trong bài, tạo bằng Web Audio nên không phải tải tệp nào.
 *  Gọi trong lúc xử lý cú bấm, vì trình duyệt chỉ cho phát tiếng khi đó. */

type Draw = (context: BaseAudioContext, start: number) => void;

/** Âm lượng tăng tức thì rồi tắt dần. */
function fade(context: BaseAudioContext, start: number, loudness: number, seconds: number, attack = 0.001): GainNode {
  const volume = context.createGain();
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
/** Tiếng ồn trắng qua bộ lọc, dùng cho tiếng va chạm và tiếng gió. */
function noise(context: BaseAudioContext, start: number, filter: BiquadFilterType, from: number, to: number, sharpness: number, loudness: number, seconds: number, attack?: number): void {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * seconds), context.sampleRate), samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const source = context.createBufferSource(), shape = context.createBiquadFilter();
  source.buffer = buffer;
  shape.type = filter;
  shape.Q.value = sharpness;
  shape.frequency.setValueAtTime(from, start);
  if (to !== from) shape.frequency.exponentialRampToValueAtTime(to, start + seconds);
  source.connect(shape).connect(fade(context, start, loudness, seconds, attack));
  source.start(start);
}

/** Phản hồi đúng, sai tới sau tiếng công tắc một chút, để nghe ra hai tiếng riêng. */
const AFTER_SWITCH = 0.12;

export const SOUNDS = {
  /** Chọn đáp án: một tiếng "tạch" khẽ. */
  tap(context, start) {
    noise(context, start, 'bandpass', 2400, 2400, 1.2, 0.22, 0.018);
    tone(context, start, 900, 420, 0.07, 0.035, 'triangle');
  },
  /** Bấm Kiểm tra: gạt công tắc, hai tiếng cạch sát nhau, tiếng sau cao và đanh hơn. */
  toggle(context, start) {
    noise(context, start, 'bandpass', 1700, 1700, 2.5, 0.5, 0.022);
    tone(context, start, 320, 180, 0.16, 0.04, 'triangle');
    noise(context, start + 0.05, 'bandpass', 3600, 3600, 3, 0.85, 0.028);
    tone(context, start + 0.05, 1250, 760, 0.14, 0.045, 'square');
  },
  /** Đúng: hai nốt chuông ngắn. */
  chime(context, start) {
    for (const [at, frequency] of [[0, 1318.5], [0.13, 1760]] as const) for (const [overtone, loudness] of [[1, 0.16], [2.76, 0.04]] as const) tone(context, start + at, frequency * overtone, frequency * overtone, loudness, 0.5 / overtone, 'sine', 0.008);
  },
  /** Sai: hơi xì ra khỏi lốp, trầm dần và êm, không giật mình. */
  deflate(context, start) {
    noise(context, start, 'lowpass', 2400, 260, 0.7, 0.24, 0.95, 0.06);
    tone(context, start, 170, 80, 0.07, 0.6, 'sine', 0.06);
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
/** Bấm Kiểm tra: tiếng công tắc, rồi tiếng đúng hoặc sai. */
export function checkSound(correct: boolean): void { play('toggle'); play(correct ? 'chime' : 'deflate', AFTER_SWITCH); }
