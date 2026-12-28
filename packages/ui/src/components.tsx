import type { ButtonHTMLAttributes, CSSProperties, InputHTMLAttributes, ReactNode, Ref } from 'react';
import { Icon } from './icons.tsx';

export function Button({ kind = 'primary', className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary' | 'quiet'; ref?: Ref<HTMLButtonElement> }) {
  return <button type="button" className={`button ${kind} ${className}`} {...rest} />;
}

/** Nút tròn chỉ có biểu tượng nên bắt buộc có nhãn đọc. */
export function IconButton({ label, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" className={`icon-button ${className}`} aria-label={label} {...rest} />;
}

export function Field({ label, note, error, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; note?: string; error?: boolean }) {
  return <label className="field">{label}<input aria-invalid={error || undefined} {...rest} />{note && <span className="field-note">{note}</span>}</label>;
}

/** Thanh tiến độ cả lộ trình, mỗi chương một đoạn dài theo số bài. */
export function CourseBar({ label, segments }: { label: string; segments: { hue: number; done: number; all: number }[] }) {
  const sum = (key: 'done' | 'all'): number => segments.reduce((total, segment) => total + segment[key], 0);
  return (
    <div className="course-bar" role="progressbar" aria-label={label} aria-valuenow={sum('done')} aria-valuemin={0} aria-valuemax={sum('all')}>
      {segments.map(({ hue, done, all }, i) => <span key={i} data-hue={hue} style={{ flexGrow: all }}><i style={{ width: `${(done / all) * 100}%` }} /></span>)}
    </div>
  );
}

/** Vạch bước ở đầu bài: mỗi bước một viên. */
/** skipped: vị trí những câu bị bỏ qua, vạch của chúng không sáng. */
export function StepDots({ label, count, index, done, skipped = [] }: { label: string; count: number; index: number; done: boolean; skipped?: readonly number[] }) {
  const stateOf = (i: number): string => (i > index ? 'later' : i === index ? (done ? 'done' : 'current') : skipped.includes(i) ? 'skipped' : 'done');
  return (
    <div className="step-dots" role="progressbar" aria-label={label} aria-valuenow={index + (done ? 1 : 0) - skipped.filter((i) => i < index).length} aria-valuemin={0} aria-valuemax={count}>
      {Array.from({ length: count }, (_, i) => <span key={i} data-state={stateOf(i)} />)}
    </div>
  );
}

export type Verdict = 'ok' | 'retry' | null;
/** Lựa chọn luôn trung tính cho tới khi kiểm tra, để màu không gợi ra đáp án. */
export function Choice({ picked, verdict, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { picked: boolean; verdict: Verdict }) {
  return <button type="button" className={`choice ${className}`} aria-pressed={picked} data-verdict={picked && verdict ? verdict : undefined} {...rest} />;
}

/** Thanh trượt có thông báo giá trị bằng chữ. quantity chọn màu theo đại lượng. */
export function Slider({ label, valueText, value, onChange, quantity, style, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & { label: string; valueText: string; value: number; onChange(value: number): void; quantity?: string; style?: CSSProperties }) {
  return <input type="range" className="slider" aria-label={label} aria-valuetext={valueText} value={value} data-range={quantity} style={style} onChange={(event) => onChange(event.target.valueAsNumber)} {...rest} />;
}

export function FeedbackBar({ tone, title, text, children }: { tone: 'ok' | 'retry' | 'hint'; title: string; text: string; children: ReactNode }) {
  return (
    <div className="feedback" data-tone={tone}>
      <div className="feedback-body"><Icon name={tone} size={28} /><div><strong>{title}</strong><p>{text}</p></div></div>
      {children}
    </div>
  );
}
