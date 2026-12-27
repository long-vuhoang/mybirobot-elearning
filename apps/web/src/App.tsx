import type { Settings } from 'contracts';
import { useEffect, useState } from 'react';
import { TEXT } from './text.ts';

/** Khung trống của giai đoạn 0: thanh trên và nút sáng/tối. Các màn được thêm ở giai đoạn 1. */
export function App() {
  const [theme, setTheme] = useState<Settings['theme']>('dark');
  useEffect(() => { document.documentElement.dataset['theme'] = theme; }, [theme]);

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <span className="logo">
            <svg width="28" height="28" viewBox="0 0 32 32" fill="none" stroke="var(--brand-text)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="9" y="3" width="14" height="11" rx="3" /><path d="M11 14 8 21l3 7H7M21 14l3 7-3 7h4" />
            </svg>
            <strong>{TEXT.brand}</strong>
          </span>
          <button type="button" className="icon-button" aria-label={theme === 'dark' ? TEXT.toLight : TEXT.toDark} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
            </svg>
          </button>
        </div>
      </header>
      <main className="page"><h1>{TEXT.home}</h1></main>
    </>
  );
}
