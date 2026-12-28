/** Bảng đồ trang trí bên phải: màu, phụ kiện, sticker, cọ vẽ. Chỉ vẽ và báo ra ngoài. */
import type { RobotLook, RobotName } from 'contracts';
import { type KeyboardEvent, type ReactNode, useId } from 'react';
import { Button } from 'ui';
import { BARE, paintAll, PAINTS, PRESETS, SHELL, stickerImage, STICKERS, toggleWear, WARDROBE } from '../../scene3d/index.ts';
import { type Tool, ToolIcon } from './icons.tsx';
import { TEXT } from './text.ts';

const PICTURES = import.meta.glob<string>('./wear/*.webp', { eager: true, query: '?url', import: 'default' });
/** Thứ tự các chỗ đeo trên màn. Chỗ mới chưa có trong danh sách thì xếp cuối. */
const SLOTS = [...new Set([...Object.keys(TEXT.slots), ...Object.keys(WARDROBE)])].filter((slot) => WARDROBE[slot]);
const TOOLS = Object.keys(TEXT.tools) as Tool[];

export interface Choice { tool: Tool; color: string; sticker: string; stickerSize: number; brushSize: number; erasing: boolean }
export interface ToolboxProps { name: RobotName; parts: readonly string[]; look: RobotLook; choice: Choice; /** Còn chờ robot hiện ra. */ disabled: boolean; choose(part: Partial<Choice>): void; change(next: RobotLook): void; glow(part: string | null): void; children: ReactNode }

function Colors({ now, onPick }: { now: string; onPick(color: string): void }) {
  const known = PAINTS.some(({ color }) => color === now);
  return (
    <div className="deco-colors">
      {PAINTS.map(({ name, color }) => <button key={color} type="button" aria-label={name} aria-pressed={now === color} style={{ background: color }} onClick={() => onPick(color)} />)}
      <label className="deco-any" data-on={!known || undefined}><input type="color" aria-label={TEXT.anyColor} value={now} onChange={({ target }) => onPick(target.value.toUpperCase())} /></label>
    </div>
  );
}
const Sizes = ({ label, now, onPick, dots }: { label: string; now: number; onPick(size: number): void; dots?: boolean }) => (
  <div className="deco-sizes" role="group" aria-label={label}>{TEXT.sizes.map((name, i) => <button key={name} type="button" aria-pressed={now === i} onClick={() => onPick(i)}>{dots && <i style={{ width: 8 + i * 8, height: 8 + i * 8 }} />}{name}</button>)}</div>
);

export function Toolbox({ name, parts, look, choice, disabled, choose, change, glow, children }: ToolboxProps) {
  const { tool, color, sticker, stickerSize, brushSize, erasing } = choice, id = useId(), names = TEXT.partNames[name];
  const onKey = (event: KeyboardEvent<HTMLDivElement>): void => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = TOOLS[(TOOLS.indexOf(tool) + step + TOOLS.length) % TOOLS.length]!;
    choose({ tool: next });
    document.getElementById(`${id}-${next}`)?.focus();
  };
  return (
    <section className="deco-panel" aria-label={TEXT.toolbox}>
      <div role="tablist" aria-label={TEXT.toolbox} className="deco-tools" onKeyDown={onKey}>{TOOLS.map((one) => <button key={one} id={`${id}-${one}`} type="button" role="tab" aria-selected={tool === one} aria-controls={`${id}-panel`} tabIndex={tool === one ? 0 : -1} onClick={() => choose({ tool: one })}><ToolIcon tool={one} />{TEXT.tools[one]}</button>)}</div>
      {/* Khóa theo mục: đổi mục là bảng mới, đứng ở đầu chứ không ở chỗ cuộn của mục trước. */}
      <div key={tool} role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${tool}`} className="deco-body scalable" inert={disabled}>
        {tool === 'color' && <>
          <h2>{TEXT.pickColor}</h2><Colors now={color} onPick={(next) => choose({ color: next })} />
          <h2>{TEXT.parts}</h2>
          <div className="deco-parts">{parts.map((part) => <button key={part} type="button" onPointerEnter={() => glow(part)} onPointerLeave={() => glow(null)} onFocus={() => glow(part)} onBlur={() => glow(null)} onClick={() => change({ ...look, colors: { ...look.colors, [part]: color } })}><i style={{ background: look.colors[part] ?? SHELL }} />{names[part] ?? part}</button>)}</div>
          <h2>{TEXT.presets}</h2>
          <div className="deco-presets">{PRESETS.map(({ name: preset, colors }) => <button key={preset} type="button" onClick={() => change({ ...look, colors: paintAll(parts, colors) })}><span aria-hidden="true">{colors.map((one) => <i key={one} style={{ background: one }} />)}</span>{preset}</button>)}</div>
        </>}
        {tool === 'wear' && SLOTS.map((slot) => <div key={slot} role="group" aria-labelledby={`${id}-${slot}`}><h2 id={`${id}-${slot}`}>{TEXT.slots[slot] ?? slot}</h2>
          <div className="deco-items">{WARDROBE[slot]!.map((kind) => <button key={kind} type="button" aria-pressed={look.wear[slot] === kind} onClick={() => change(toggleWear(look, slot, kind))}><img src={PICTURES[`./wear/${slot}-${kind}.webp`]} alt="" />{TEXT.wear[`${slot}/${kind}`] ?? kind}</button>)}</div></div>)}
        {tool === 'sticker' && <>
          <h2>{TEXT.tools.sticker}</h2>
          <div className="deco-items">{STICKERS.map((kind) => <button key={kind} type="button" aria-pressed={sticker === kind} onClick={() => choose({ sticker: kind })}><img src={stickerImage(kind).toDataURL()} alt="" />{TEXT.stickers[kind] ?? kind}</button>)}</div>
          <h2>{TEXT.size}</h2><Sizes label={TEXT.size} now={stickerSize} onPick={(size) => choose({ stickerSize: size })} />
          {look.stickers.length > 0 && <Button kind="quiet" onClick={() => change({ ...look, stickers: look.stickers.slice(0, -1) })}>{TEXT.peel}</Button>}
        </>}
        {tool === 'brush' && <>
          <h2>{TEXT.brushColor}</h2><Colors now={color} onPick={(next) => choose({ color: next, erasing: false })} />
          <h2>{TEXT.line}</h2><Sizes label={TEXT.line} now={brushSize} dots onPick={(size) => choose({ brushSize: size })} />
          <div className="deco-sizes"><button type="button" aria-pressed={!erasing} onClick={() => choose({ erasing: false })}>{TEXT.pen}</button><button type="button" aria-pressed={erasing} onClick={() => choose({ erasing: true })}>{TEXT.eraser}</button></div>
          {look.strokes.length > 0 && <Button kind="quiet" onClick={() => change({ ...look, strokes: BARE.strokes })}>{TEXT.wipe}</Button>}
        </>}
      </div>
      <footer className="deco-foot scalable">{children}</footer>
    </section>
  );
}
