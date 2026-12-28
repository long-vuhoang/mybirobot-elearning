import type { ReactNode } from 'react';

/** Biểu tượng nét, khung 24 × 24, lấy từ màn mẫu. Luôn là trang trí: nhãn đọc nằm ở nút chứa nó. */
const ICONS = {
  home: { width: 2.2, body: <path d="M4 10.5 12 4l8 6.5V20h-5.5v-6h-5v6H4z" /> },
  path: { width: 2.2, body: <><circle cx="7" cy="5.5" r="2.5" /><circle cx="16.5" cy="12" r="2.5" /><circle cx="7" cy="18.5" r="2.5" /><path d="M9 7l5.5 3.7M14.5 13.3 9 17" /></> },
  account: { width: 2.2, body: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20c1.2-4 4-6 7.500-6s6.300 2 7.500 6" /></> },
  theme: { width: 2, body: <><circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" /></> },
  close: { width: 2.6, body: <path d="M6 6l12 12M18 6 6 18" /> },
  pen: { width: 2.2, body: <path d="M4 20l1.200-4.800L16.500 3.900a1.800 1.800 0 0 1 2.600 0l1 1a1.800 1.800 0 0 1 0 2.600L8.800 18.800z" /> },
  check: { width: 2.6, body: <path d="M5 12.5 9.5 17 19 7.5" /> },
  chevronDown: { width: 2.2, body: <path d="M6 9l6 6 6-6" /> },
  flame: { width: 0, body: <path fill="currentColor" d="M12.6 2.2c.5 3.500-1.200 5.200-2.700 7C9 10.300 8.500 11.200 8.500 12.200c-1-.5-1.500-1.500-1.500-2.700C5 11.300 4 13.500 4 15.500 4 19.300 7.500 22 12 22s8-2.800 8-7c0-5-4.300-7.500-7.400-12.800zM12 19.600c-1.900 0-3.200-1.200-3.200-2.800 0-1.900 1.700-2.700 2.900-4.500 1.600 1.300 3.500 2.700 3.500 4.500 0 1.600-1.300 2.800-3.200 2.800z" /> },
  ok: { width: 2.4, body: <><circle cx="12" cy="12" r="10" /><path d="M7.5 12.3l3 3 6-6.300" /></> },
  retry: { width: 2.4, body: <><circle cx="12" cy="12" r="10" /><path d="M12 7v6M12 16.5v.1" /></> },
  xp: { width: 0, body: <><path fill="currentColor" d="M10 3.500c1 5.700 3.200 8.100 9 9.500-5.800 1.400-8 3.800-9 9.500-1-5.700-3.200-8.100-9-9.500 5.800-1.400 8-3.800 9-9.500z" /><path strokeWidth="1.900" d="M19.200 2.300v5.400M16.500 5h5.400" /></> },
  hint: { width: 2.4, body: <><circle cx="12" cy="12" r="10" /><path d="M9.400 9.500a2.700 2.700 0 1 1 3.900 2.400c-.8.5-1.300 1-1.300 2M12 17v.1" /></> },
} satisfies Record<string, { width: number; body: ReactNode }>;

export function Icon({ name, size = 20, className }: { name: keyof typeof ICONS; size?: number; className?: string }) {
  const { width, body } = ICONS[name];
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{body}</svg>;
}

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="var(--brand-text)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="3" width="14" height="11" rx="3" /><path d="M11 14 8 21l3 7H7M21 14l3 7-3 7h4" />
    </svg>
  );
}

const STAR = 'M50 15L60.9 36L84.2 39.9L67.6 56.7L71.2 80.1L50 69.5L28.8 80.1L32.4 56.7L15.8 39.9L39.1 36Z';
/** Ngôi sao mốc học. Màu theo trạng thái nằm trong CSS. */
export function MilestoneStar({ state, size }: { state: 'done' | 'current' | 'locked'; size: number }) {
  return (
    <svg className="milestone" data-state={state} width={size} height={size} viewBox="0 0 100 100" strokeWidth="13" strokeLinejoin="round" aria-hidden="true">
      <path className="milestone-edge" d={STAR} transform="translate(0 7)" /><path className="milestone-face" d={STAR} />
    </svg>
  );
}
