/** Học sinh chọn Bớt chuyển động trong Tài khoản, hoặc máy đã bật sẵn. */
export const lessMotion = (): boolean => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;
