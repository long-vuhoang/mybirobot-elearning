import { useCallback, useEffect, useRef, type PointerEvent } from 'react';
import { TEXT } from './text.ts';

type Stroke = [x: number, y: number][];

/** Giấy nháp trong suốt phủ lên bài. Cất đi là mất. */
export function ScratchPad() {
  const canvas = useRef<HTMLCanvasElement>(null), strokes = useRef<Stroke[]>([]), current = useRef<Stroke | null>(null);

  const draw = useCallback((stroke: Stroke, from = 0): void => {
    const context = canvas.current?.getContext('2d');
    if (!context) return;
    context.beginPath();
    stroke.slice(Math.max(0, from - 1)).forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
    context.stroke();
  }, []);

  useEffect(() => {
    const element = canvas.current!;
    const fit = (): void => {
      const { clientWidth, clientHeight } = element, ratio = Math.min(2, devicePixelRatio);
      element.width = clientWidth * ratio;
      element.height = clientHeight * ratio;
      const context = element.getContext('2d')!;
      context.scale(ratio, ratio);
      Object.assign(context, { strokeStyle: getComputedStyle(element).getPropertyValue('--force'), lineWidth: 4, lineCap: 'round', lineJoin: 'round' });
      strokes.current.forEach((stroke) => draw(stroke));
    };
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    return () => observer.disconnect();
  }, [draw]);

  const down = (event: PointerEvent<HTMLCanvasElement>): void => {
    event.currentTarget.setPointerCapture(event.pointerId);
    current.current = [[event.nativeEvent.offsetX, event.nativeEvent.offsetY]];
    strokes.current.push(current.current);
  };
  const move = (event: PointerEvent<HTMLCanvasElement>): void => {
    const stroke = current.current, before = stroke?.length ?? 0;
    if (!stroke) return;
    const batch = event.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const point of batch.length ? batch : [event.nativeEvent]) stroke.push([point.offsetX, point.offsetY]);
    draw(stroke, before);
  };
  const up = (): void => { current.current = null; };
  return <canvas ref={canvas} className="pad" role="img" aria-label={TEXT.pad} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />;
}
