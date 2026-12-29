/** Hình của bốn mục đồ trang trí. Tự vẽ thay vì dùng emoji, để máy nào cũng thấy giống nhau. */
import type { ReactNode } from 'react';

export type Tool = 'color' | 'wear' | 'sticker' | 'brush';
const BODY: Record<Tool, ReactNode> = {
  color: <><path d="M12 3a9 9 0 1 0 0 18c1.600 0 2-1 1.600-2.200-.5-1.500.3-2.800 2-2.800H18a3 3 0 0 0 3-3.200C20.600 7 16.800 3 12 3z" /><circle cx="7.500" cy="11.500" r=".9" fill="currentColor" /><circle cx="10.500" cy="7.500" r=".9" fill="currentColor" /><circle cx="15.200" cy="8" r=".9" fill="currentColor" /></>,
  wear: <><path d="M3 18.500c2.500 1.600 15.500 1.600 18 0" /><path d="M6.500 18.800 8 5.500c2.500-1.300 5.500-1.300 8 0l1.500 13.300" /><path d="M7.200 14.200c3 1.200 6.600 1.200 9.600 0" /></>,
  sticker: <path d="m12 3.200 2.700 5.600 6.100.8-4.500 4.200 1.100 6.100L12 17l-5.400 2.900 1.100-6.100-4.500-4.200 6.100-.8z" />,
  brush: <><path d="M20.500 3.500c-4.500 1.600-8.500 5-11 9.500l2.500 2.500c4.500-2.500 7.200-7 8.500-12z" /><path d="M9 14c-2.500-.3-3.800 1.300-4 3-.1 1.300-.7 2.200-2 2.800 2.800 1.400 8.300.8 8.500-3.300" /></>,
};
export const ToolIcon = ({ tool }: { tool: Tool }) => <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{BODY[tool]}</svg>;
export const TurnIcon = ({ flip }: { flip?: boolean }) => <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path transform={flip ? 'matrix(-1 0 0 1 24 0)' : undefined} d="M4 12a8 8 0 1 0 2.600-5.900M6 2v5h5" /></svg>;
/** Mũi tên đổi robot. */
export const SwapIcon = ({ flip }: { flip?: boolean }) => <svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}><path d="M9 5l7 7-7 7" /></svg>;
