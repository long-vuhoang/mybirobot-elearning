/** Một ít pháo giấy khi xong bài. Không cần thư viện. */
import './celebrate.css';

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
