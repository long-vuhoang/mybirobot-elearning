import { TEXT } from './text.ts';

const STAR = 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z';
/** Sao điểm của bài thực hành, khác với ngôi sao mốc học ở Lộ trình. */
export const Stars = ({ earned, size }: { earned: number; size: number }) => (
  <div className="lab-stars" style={{ gap: Math.round(size / 5.5) }} role="img" aria-label={TEXT.stars(earned)}>
    {[1, 2, 3].map((n) => <svg key={n} width={size} height={size} viewBox="0 0 24 24" strokeWidth={size > 40 ? 1.2 : 1.6} strokeLinejoin="round" data-earned={n <= earned || undefined} aria-hidden="true"><path d={STAR} /></svg>)}
  </div>
);
