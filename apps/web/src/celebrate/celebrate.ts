/** Tiếng ting ting khi đúng và một ít pháo giấy khi xong bài. Không cần tệp âm thanh hay thư viện. */
import './celebrate.css';

let audio: AudioContext | undefined;

/** Hai nốt chuông ngắn. Gọi trong lúc xử lý cú bấm, vì trình duyệt chỉ cho phát tiếng khi đó. */
export function chime(): void {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
    const { currentTime: now, destination } = audio;
    for (const [at, frequency] of [[0, 1318.5], [0.13, 1760]] as const) for (const [overtone, loudness] of [[1, 0.16], [2.76, 0.04]] as const) {
      const tone = audio.createOscillator(), volume = audio.createGain(), start = now + at;
      tone.frequency.value = frequency * overtone;
      volume.gain.setValueAtTime(0, start);
      volume.gain.linearRampToValueAtTime(loudness, start + 0.008);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.5 / overtone);
      tone.connect(volume).connect(destination);
      tone.start(start);
      tone.stop(start + 0.55);
    }
  } catch { /* Máy không có loa thì thôi, không ảnh hưởng việc học. */ }
}

const COLORS = ['--star', '--star-now', '--brand', '--ok-text', '--force-text'], PIECES = 36;
/** Bung từ giữa một phần tử rồi rơi xuống, khoảng một giây rưỡi. Tôn trọng lựa chọn Bớt chuyển động. */
export function confetti(from: Element): void {
  if (document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = from.getBoundingClientRect(), layer = document.createElement('div');
  layer.className = 'confetti';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.left = `${box.left + box.width / 2}px`;
  layer.style.top = `${box.top + box.height / 2}px`;
  const falls = Array.from({ length: PIECES }, (_, i) => {
    const piece = document.createElement('i'), angle = -Math.PI / 2 + ((i / (PIECES - 1)) - 0.5) * 2.6, reach = 90 + Math.random() * 130;
    piece.style.background = `var(${COLORS[i % COLORS.length]})`;
    layer.append(piece);
    const [x, y, turn] = [Math.cos(angle) * reach, Math.sin(angle) * reach, 360 + Math.random() * 540];
    return piece.animate([
      { transform: 'translate(0, 0) rotate(0) scale(.4)', opacity: 1, easing: 'cubic-bezier(.1, .8, .3, 1)' },
      { transform: `translate(${x}px, ${y}px) rotate(${turn / 2}deg) scale(1)`, opacity: 1, offset: 0.35, easing: 'cubic-bezier(.4, 0, .9, .6)' },
      { transform: `translate(${x * 1.25}px, ${y + 260}px) rotate(${turn}deg) scale(1)`, opacity: 0 },
    ], { duration: 1400 + Math.random() * 400, fill: 'forwards' }).finished;
  });
  document.body.append(layer);
  void Promise.allSettled(falls).then(() => layer.remove());
}
