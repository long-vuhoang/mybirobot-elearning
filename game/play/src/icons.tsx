/** Biểu tượng riêng của Playground, cùng kiểu nét với ui. */
import type { ReactNode } from 'react';

const Line = ({ size, width = 2.2, children }: { size: number; width?: number; children: ReactNode }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;
export const Back = ({ size = 22 }: { size?: number }) => <Line size={size} width={2.6}><path d="M15 5l-7 7 7 7" /></Line>;
export const Next = ({ size = 22 }: { size?: number }) => <Line size={size} width={2.6}><path d="M9 5l7 7-7 7" /></Line>;
export const Lock = () => <Line size={16}><rect x="5" y="11" width="14" height="9" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></Line>;
export const Cup = ({ size = 20 }: { size?: number }) => <Line size={size}><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3.500 4M17 6h3a3 3 0 0 1-3.500 4M12 14v4M8.500 20h7" /></Line>;
export const Brush = () => <Line size={18}><path d="M20 4 10.500 13.500M9 13c-3 0-4 2-4 4 0 1-1 2-2 2 1 1 3 1.500 4.500 1.500C10 20.500 12 19 12 16z" /></Line>;
