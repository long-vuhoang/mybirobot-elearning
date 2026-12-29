/** Khung của một câu hỏi: vạch bước, giấy nháp, câu hỏi với hình và lựa chọn, dải ở đáy. Bài lý thuyết và ôn chương dùng chung. */
import type { ReviewQuestion } from 'contracts';
import { type ReactNode, type RefObject, useEffect, useRef, useState } from 'react';
import { Choice, Icon, IconButton, type Verdict } from 'ui';
import { drawsOptions, StepWidget } from '../widgets/index.ts';
import { ScratchPad } from './ScratchPad.tsx';
import { TEXT } from './text.ts';
import { useFit } from './useFit.ts';
import './player.css';

/** Bấm Tiếp tục thì câu cũ mờ đi trong chừng này rồi câu mới mới trượt vào. Dài hơn tiếng búng tay (0,18 giây), để tiếng kêu xong rồi mới thấy câu mới. */
const LEAVE_MS = 280;

export interface Turning {
  title: RefObject<HTMLHeadingElement | null>;
  scroller: RefObject<HTMLElement | null>;
  /** Câu cũ đang mờ đi. */
  leaving: boolean;
  /** Đã sang câu khác từ lúc mở bài, nên câu đang hiện là câu trượt vào. */
  slides: boolean;
  /** Đang chuyển câu. Đọc thẳng từ bộ hẹn giờ, vì hai cú bấm dồn một nhịp thì leaving chưa kịp đổi. */
  busy(): boolean;
  turn(then: () => void): void;
}
/** Chuyển câu: câu cũ mờ đi, rồi câu mới hiện ra từ đầu trang. */
export function useTurning(index: number): Turning {
  const title = useRef<HTMLHeadingElement>(null), scroller = useRef<HTMLElement>(null), opened = useRef(index), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [leaving, setLeaving] = useState(false), [first] = useState(index);
  // Học bằng bàn phím: sang bước mới thì về đầu bài.
  useEffect(() => {
    if (opened.current === index) return;
    opened.current = index;
    // Câu mới còn đang trượt từ mép phải vào. Để trình duyệt tự cuộn tới tiêu đề thì cả khung lệch ngang.
    title.current?.focus({ preventScroll: true });
    scroller.current?.scrollTo(0, 0);
  }, [index]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return {
    title, scroller, leaving, slides: index !== first, busy: () => timer.current !== undefined,
    turn(then) {
      if (timer.current) return;
      setLeaving(true);
      timer.current = setTimeout(() => { timer.current = undefined; then(); setLeaving(false); }, LEAVE_MS);
    },
  };
}

export interface StepFrameProps {
  step: ReviewQuestion;
  index: number;
  /** Dòng nhỏ dưới câu hỏi. */
  note: string;
  choice: number | null;
  value: number;
  verdict: Verdict;
  kid: boolean;
  turning: Turning;
  /** Nút thoát, vạch bước và nút đổi nền. */
  exit: ReactNode;
  dots: ReactNode;
  tools: ReactNode;
  /** Bóng đèn gợi ý. Ôn chương thì không có. */
  hint?: ReactNode;
  onPick(choice: number): void;
  onDrag(value: number): void;
  /** Dải ở đáy: các nút, hoặc phản hồi. */
  children: ReactNode;
}
export function StepFrame({ step, index, note, choice, value, verdict, kid, turning: { title, scroller, leaving, slides }, exit, dots, tools, hint, onPick, onDrag, children }: StepFrameProps) {
  const [pad, setPad] = useState(false), { options } = step;
  useFit(scroller, index);
  return (
    <div className="player" data-kid={kid || undefined} data-correct={verdict === 'ok' || undefined}>
      <header className="player-top">{exit}{dots}{tools}</header>
      <div className="player-frame">
        {pad && <ScratchPad key={index} />}
        <IconButton className="pad-button" label={pad ? TEXT.closePad : TEXT.openPad} aria-pressed={pad} onClick={() => setPad(!pad)}><Icon name="pen" /></IconButton>
        {hint}
        <main ref={scroller} className="player-scroll">
          <div key={index} className="player-step scalable" data-options={options ? '' : undefined} data-slides={slides || undefined} data-leaving={leaving || undefined}>
            <div><h1 ref={title} tabIndex={-1}>{step.title}</h1><p className="muted">{note}</p></div>
            <StepWidget widget={step.widget} value={value} options={options ?? []} choice={choice} verdict={verdict} onChange={onDrag} onPick={onPick} />
            {options && !drawsOptions(step.widget) && (
              <div className="options" data-count={Math.min(4, options.length)}>
                {options.map((option, i) => <Choice key={i} picked={choice === i} verdict={verdict} onClick={() => onPick(i)}>{option}</Choice>)}
              </div>
            )}
          </div>
        </main>
        <footer className="player-foot" aria-live="polite">{children}</footer>
      </div>
    </div>
  );
}
