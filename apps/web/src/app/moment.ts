/** Hộp mời hiện lúc nào. Ở Lộ trình phải chờ sao rơi, đường chảy và bài mới sáng xong, khoảng 2,4 giây, để hộp không che mất. */
export const ASK_WAIT_MS = { home: 1200, path: 3200 };
export const lessMotion = (): boolean => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;
