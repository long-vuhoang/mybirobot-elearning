/** Robot của em: tô màu, đeo phụ kiện, dán sticker và vẽ lên hai robot. Chỉ là phần vẽ, không ảnh hưởng tới mô phỏng. */
import type { RobotLook, RobotLooks, RobotName } from 'contracts';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button, Icon, IconButton } from 'ui';
import { dropSound, sparkleSound, stickerSound, turntableSound } from '../../celebrate/index.ts';
import { useRobots, useSaveRobots, useVoice } from '../../data/index.ts';
import { BARE, PAINTS, type Hands, STICKERS, Studio, withSticker, withStrokes } from '../../scene3d/index.ts';
import { Guide, LoadFailed, ThemeButton } from '../../shell/index.ts';
import { SwapIcon, TurnIcon } from './icons.tsx';
import { TEXT } from './text.ts';
import { type Choice, Toolbox } from './Toolbox.tsx';
import { useHistory } from './useHistory.ts';
import './robot.css';

const NAMES: readonly RobotName[] = ['biped', 'arms'];
const other = (name: RobotName): RobotName => (name === 'biped' ? 'arms' : 'biped');
/** Đơn vị mét trên robot. */
const DEMO_PAINT = 7;
const lessMotion = (): boolean => document.documentElement.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;
const STICKER_SIZES = [0.045, 0.075, 0.12] as const, BRUSH_SIZES = [0.006, 0.013, 0.026] as const, ERASER = 1.6;

interface Ways { /** Học sinh bấm Thoát và mọi thứ đã lưu xong. */ onExit(): void; /** Bấm Vào chơi. Chỉ bấm được khi đã lưu. */ onPlay(): void }
export function Robot(ways: Ways) {
  const { data, isError, refetch } = useRobots();
  if (data) return <Workshop saved={data} {...ways} />;
  return isError ? <LoadFailed retry={() => void refetch()} /> : null;
}

function Workshop({ saved, onExit, onPlay }: Ways & { saved: RobotLooks }) {
  const voice = useVoice(), save = useSaveRobots(), [name, setName] = useState<RobotName>('biped'), { look, looks, canUndo, change, undo } = useHistory(name, saved);
  const [choice, setChoice] = useState<Choice>({ tool: 'color', color: PAINTS[4]!.color, sticker: STICKERS[0]!, stickerSize: 1, brushSize: 1, erasing: false }), { tool } = choice;
  const [parts, setParts] = useState<string[]>([]), [over, setOver] = useState<string | null>(null), [showing, setShowing] = useState(false), [full, setFull] = useState(false), [trouble, setTrouble] = useState<'noWebgl' | 'loading' | 'failed' | null>('loading'), [tries, setTries] = useState(0), [warned, setWarned] = useState(false);
  const box = useRef<HTMLDivElement>(null), studio = useRef<Studio | null>(null);
  // Nhớ đúng bộ đồ vừa lưu để so. Không so với saved: từ lần lưu thứ hai, React Query đưa lại một bản sao nên lúc nào cũng khác.
  const [kept, setKept] = useState<Record<RobotName, RobotLook>>(() => ({ biped: saved.biped ?? BARE, arms: saved.arms ?? BARE }));
  const unsaved = Object.fromEntries(NAMES.filter((one) => looks[one] !== kept[one]).map((one) => [one, looks[one]])) as Partial<Record<RobotName, RobotLook>>, dirty = Object.keys(unsaved).length > 0;
  const put = (next: RobotLook | null): void => { setFull(!next); if (next) change(next); };
  const stick = (next: RobotLook | null): void => { if (next) stickerSound(); put(next); };

  const hands: Hands = {
    tap: ({ part, at, normal }) => {
      if (tool === 'color') put({ ...look, colors: { ...look.colors, [part]: choice.color } });
      // Nghiêng nhẹ mỗi cái một kiểu, cho giống dán tay.
      if (tool === 'sticker') stick(withSticker(look, { kind: choice.sticker, part, at, normal, size: STICKER_SIZES[choice.stickerSize]!, spin: (Math.random() - 0.5) / 2 }));
    },
    brush: () => (tool === 'brush' ? { color: choice.erasing ? null : choice.color, size: BRUSH_SIZES[choice.brushSize]! * (choice.erasing ? ERASER : 1) } : null),
    stroke: (strokes) => {
      const next = withStrokes(look, strokes);
      put(next);
      // Kín nét thì xóa nét vừa vẽ thử trên màn: đưa lại đúng bộ cũ, nhưng là một bộ mới để phải vẽ lại.
      if (!next) studio.current?.dress({ ...look });
    },
    hover: (part) => { setOver(part); studio.current?.glow(tool === 'color' ? part : null); },
    rested: () => setShowing(false),
  };
  // Xưởng 3D sống suốt màn này, còn các hàm trên đổi theo từng lần vẽ.
  const latest = useRef({ hands, looks });
  latest.current = { hands, looks };

  // Layout effect: phải dọn khi khung vẽ còn nằm trong trang, cùng lý do với Lab3d.
  useLayoutEffect(() => {
    let made: Studio;
    try { made = new Studio(box.current!, { tap: (hit) => latest.current.hands.tap(hit), brush: () => latest.current.hands.brush(), stroke: (strokes) => latest.current.hands.stroke(strokes), hover: (part) => latest.current.hands.hover(part), rested: () => latest.current.hands.rested() }); } catch { setTrouble('noWebgl'); return; }
    studio.current = made;
    return () => { studio.current = null; made.dispose(); };
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: tries đổi là tải lại
  useEffect(() => {
    const now = studio.current;
    if (!now) return;
    let left = false, idle: ReturnType<typeof setTimeout> | undefined;
    // Còn đang dựng thì chờ một chút rồi mới báo, để chuyển qua lại không chớp chữ.
    const slow = setTimeout(() => setTrouble('loading'), 150);
    now.show(name, latest.current.looks[name], name === 'arms' ? -1 : 1).then((on) => {
      clearTimeout(slow);
      if (left || !on) return;
      setTrouble(null);
      setParts(now.parts);
      // Dựng sẵn robot kia, kèm đồ của nó, để lúc bấm chuyển là thấy ngay.
      idle = setTimeout(() => { now.prepare(other(name), latest.current.looks[other(name)]).catch(() => undefined); }, 400);
    }, () => { clearTimeout(slow); if (!left) setTrouble('failed'); });
    return () => { left = true; clearTimeout(slow); clearTimeout(idle); };
  }, [name, tries]);
  useEffect(() => { if (studio.current?.shown === name) studio.current.dress(look); }, [look, name]);
  // Đóng tab khi chưa lưu thì trình duyệt hỏi lại.
  useEffect(() => {
    if (!dirty) return;
    const ask = (event: BeforeUnloadEvent): void => event.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [dirty]);

  // Rời màn bằng nút Quay lại của trình duyệt cũng tự lưu, như bấm X. Đã rời rồi thì không ở lại để báo hỏng được.
  const closed = useRef(false), saveRest = useRef<() => void>(() => undefined);
  saveRest.current = () => { if (dirty && !closed.current) save.mutate(unsaved); };
  useEffect(() => () => saveRest.current(), []);
  const leave = (): void => {
    // Thoát thì tự lưu. Lưu hỏng thì ở lại và nói rõ, bấm Thoát lần nữa mới bỏ.
    if (!dirty || warned) { closed.current = true; onExit(); return; }
    save.mutate(unsaved, { onSuccess: () => { closed.current = true; onExit(); }, onError: () => setWarned(true) });
  };
  const onSave = (): void => save.mutate(unsaved, { onSuccess: () => { sparkleSound(); setKept((now) => ({ ...now, ...unsaved })); setWarned(false); if (studio.current?.perform()) setShowing(true); } });
  // Còn đồ chưa lưu thì chưa cho đi, để không mất công trang trí.
  const playable = !dirty && !save.isPending && (save.isSuccess || NAMES.some((one) => saved[one]));
  const turnTo = (one: RobotName): void => { if (one !== name && idle && !lessMotion()) turntableSound(); setName(one); setOver(null); setFull(false); };
  // Bàn tay làm mẫu: chọn màu rồi bấm vào robot. Robot đã có đồ thì học sinh biết cách rồi.
  const [guiding, setGuiding] = useState(!saved.biped && !saved.arms), screen = useRef<HTMLDivElement>(null);
  const torso = (): { x: number; y: number } | null => { const at = box.current?.getBoundingClientRect(); return at?.width ? { x: at.left + at.width * 0.5, y: at.top + at.height * 0.36 } : null; };
  const idle = trouble === null, { hints } = TEXT, hint = full ? TEXT.full : showing ? hints.showing : tool === 'color' ? (over ? TEXT.partNames[name][over] : hints.color) : tool === 'wear' ? hints.wear(voice) : hints[tool];
  return (
    <div ref={screen} className="deco" data-tool={tool}>
      <header className="deco-top">
        <IconButton label={TEXT.exit} disabled={save.isPending} onClick={leave}><Icon name="close" size={22} /></IconButton>
        <h1 className="sr-only">{TEXT.title(voice)}</h1>
        <div role="group" aria-label={TEXT.chooseRobot} className="deco-robots">{NAMES.map((one) => <button key={one} type="button" aria-pressed={name === one} onClick={() => turnTo(one)}>{TEXT.robots[one]}</button>)}</div>
        <ThemeButton />
      </header>
      <main className="deco-main">
        <section className="deco-stage">
          <div ref={box} className="deco-canvas" role="img" aria-label={TEXT.stage} hidden={trouble === 'noWebgl'} />
          {trouble && <div className="deco-cover" data-loading={trouble === 'loading' || undefined} role={trouble === 'loading' ? 'status' : 'alert'}><p>{trouble === 'loading' ? TEXT.loading : trouble === 'failed' ? TEXT.loadFailed : TEXT.noWebgl}</p>{trouble === 'failed' && <Button kind="quiet" onClick={() => { setTrouble('loading'); setTries(tries + 1); }}>{TEXT.tryAgain}</Button>}</div>}
          {idle && <>
            <p className="deco-hint" data-full={full || undefined}>{hint}</p>
            <div className="deco-undo"><Button kind="quiet" disabled={!canUndo} onClick={() => { setFull(false); undo(); }}>{TEXT.undo}</Button><Button kind="quiet" disabled={look === BARE} onClick={() => put(BARE)}>{TEXT.restart}</Button></div>
            <button type="button" className="deco-swap" data-side={name === 'biped' ? 'right' : 'left'} aria-label={TEXT.toRobot[other(name)]} onClick={() => turnTo(other(name))}><SwapIcon flip={name === 'arms'} /></button>
            <div className="deco-turn"><IconButton label={TEXT.turnLeft} onClick={() => studio.current?.spin(-0.8)}><TurnIcon /></IconButton><IconButton label={TEXT.turnRight} onClick={() => studio.current?.spin(0.8)}><TurnIcon flip /></IconButton></div>
          </>}
        </section>
        <Toolbox name={name} parts={parts} look={look} choice={choice} disabled={!idle} choose={(part) => { if (part.color) dropSound(); setChoice({ ...choice, ...part }); if (part.tool) studio.current?.glow(null); }} change={put} glow={(part) => studio.current?.glow(part)}>
          {save.isError && <p className="form-error" role="alert">{TEXT.saveFailed}{warned && ` ${TEXT.leaveAnyway}`}</p>}
          <div className="deco-go">
            <Button kind={playable ? 'quiet' : 'primary'} disabled={!idle || save.isPending} onClick={onSave}>{save.isPending ? TEXT.saving : save.isSuccess && !dirty ? TEXT.saved : TEXT.save[name]}</Button>
            <Button className="deco-play" disabled={!playable} onClick={onPlay}>{TEXT.play}</Button>
          </div>
        </Toolbox>
      </main>
      {guiding && idle && tool === 'color' && <Guide how="tap" screen=".deco" from={() => screen.current?.querySelector(`.deco-colors button:nth-child(${DEMO_PAINT + 1})`) ?? null} to={torso} small={0.5} onPress={() => setGuiding(false)}><i className="deco-drop" style={{ background: PAINTS[DEMO_PAINT]!.color }} /></Guide>}
    </div>
  );
}
