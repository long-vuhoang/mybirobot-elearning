/** Trên điện thoại, dải kết quả nằm dưới đáy trang. Chạy đúng thì cuộn tới đó, để học sinh thấy sao và bấm nộp luôn. Màn rộng thì cả phòng nằm gọn trong một màn, không có gì để cuộn. */
export function showResult(foot: HTMLElement | null): void {
  if (!foot || document.documentElement.scrollHeight <= window.innerHeight + 1) return;
  const calm = document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  foot.scrollIntoView({ block: 'end', behavior: calm ? 'auto' : 'smooth' });
}
