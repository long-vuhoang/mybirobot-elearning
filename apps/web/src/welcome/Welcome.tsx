/** Phần chào học sinh mới: mỗi slide vài đoạn phim ngắn và một câu. Hiện một lần sau lần đăng nhập đầu, xem lại được từ Tài khoản. */
import type { Me } from 'contracts';
import { useEffect, useMemo, useState } from 'react';
import { Button, StepDots } from 'ui';
import { snapSound } from '../celebrate/index.ts';
import { shortName, useCourse, useVoice } from '../data/index.ts';
import { MailButton } from '../shell/index.ts';
import { type Slide, slidesFor } from './slides.ts';
import { TEXT } from './text.ts';
import './welcome.css';

const FILES = import.meta.glob<string>('./films/*.mp4', { eager: true, query: '?url', import: 'default' });
const urlOf = (film: string): string | undefined => FILES[`./films/${film}.mp4`];
const lessMotion = (): boolean => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Welcome({ me, onDone }: { me: Me; /** Xem hết hoặc bấm Bỏ qua. */ onDone(): void }) {
  const level = me.class!.level, { data, failed } = useCourse(level), voice = useVoice(), { theme } = me.settings;
  const slides = useMemo(() => (data || failed ? slidesFor(shortName(me.displayName), voice, data?.course.chapters ?? [], theme) : null), [data, failed, me.displayName, voice, theme]);
  // Chờ có danh sách chương rồi mới hiện, để hàng chấm không dài ra giữa chừng. Không tải được thì chào không có phần chương.
  return slides && <Show slides={slides} kid={level === 'lop5'} onDone={onDone} />;
}

function Show({ slides, kid, onDone }: { slides: Slide[]; kid: boolean; onDone(): void }) {
  const [at, setAt] = useState(0), slide = slides[at]!, last = at === slides.length - 1, still = lessMotion();
  useEffect(() => {
    const onKey = ({ key }: KeyboardEvent): void => { const by = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0; if (!by) return; snapSound(); setAt((now) => Math.max(0, Math.min(slides.length - 1, now + by))); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [slides.length]);
  return (
    <div className="welcome" data-kid={kid || undefined} data-hue={slide.chapter && ((slide.chapter - 1) % 5) + 1}>
      <header className="welcome-top"><StepDots label={TEXT.progress} count={slides.length} index={at} done={false} /><MailButton /><button type="button" className="welcome-skip" onClick={() => { snapSound(); onDone(); }}>{TEXT.skip}</button></header>
      <main className="welcome-body">
        <div key={slide.id} className="welcome-clips" data-count={slide.clips.length} data-chapter={slide.chapter}>
          {slide.clips.map(({ film, label }, i) => (
            <figure key={film} style={{ animationDelay: `${i * 90}ms` }}>
              {/* Phim không có tiếng và không có lời, nội dung đã nằm ở tiêu đề. Bớt chuyển động thì đứng yên, bấm mới chạy. */}
              <video src={urlOf(film)} autoPlay={!still} controls={still} muted loop playsInline aria-label={label ?? slide.title} />
              {label && <figcaption>{label}</figcaption>}
            </figure>
          ))}
        </div>
        <div className="welcome-text" aria-live="polite">
          {slide.chapter && <span className="welcome-chapter">{TEXT.chapter(slide.chapter)}</span>}
          <h1>{slide.title}</h1>
          {slide.line && <p>{slide.line}</p>}
        </div>
        {slide.source && <small className="welcome-source">{slide.source}</small>}
      </main>
      <footer className="welcome-foot">
        {at > 0 && <Button kind="quiet" onClick={() => { snapSound(); setAt(at - 1); }}>{TEXT.back}</Button>}
        <Button autoFocus onClick={() => { snapSound(); if (last) onDone(); else setAt(at + 1); }}>{slide.next ?? TEXT.next}</Button>
      </footer>
      {/* Tải sẵn phim của slide sau, để bấm Tiếp tục là thấy ngay. */}
      {slides[at + 1]?.clips.map(({ film }) => <video key={film} src={urlOf(film)} preload="auto" muted hidden />)}
    </div>
  );
}
