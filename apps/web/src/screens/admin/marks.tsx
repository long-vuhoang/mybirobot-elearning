/** Biểu tượng riêng của khu quản trị, cùng nét với biểu tượng ở ui. Luôn là trang trí. */
const MARKS = { upload: 'M12 15V4M7 9l5-5 5 5M4 15v5h16v-5', done: 'M4 12.5 9.5 18 20 7', warn: 'M12 9v5M12 17v.1M12 3.5 2.5 20h19z' } as const;
export const Mark = ({ name, size = 18 }: { name: keyof typeof MARKS; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={MARKS[name]} /></svg>;
