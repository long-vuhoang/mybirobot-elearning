/** Vùng ghép khối lệnh. Tải riêng vì chỉ bài khối mới cần Blockly. */
import { type BlockName, Blockly, buildToolbox, generateCode, registerBlocks } from 'blockly-bridge';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { Icon } from 'ui';
import { assignGroups, blocklyTheme } from './blockColors.ts';
import { blockSounds } from './blockSounds.ts';
import { BLOCKLY_TEXT, TEXT } from './text.ts';

export interface BlockProgram { /** Các khối dưới dạng dữ liệu, để lưu nháp và nộp. */ workspace: unknown; code: string; count: number }

/** Số khối học sinh đã dùng. Ô số gắn sẵn trong khối không tính. */
const countOf = (workspace: Blockly.Workspace): number => workspace.getAllBlocks(false).filter((block) => !block.isShadow()).length;
/** Bề rộng tối thiểu của chỗ ghép khối, cạnh cột khối. */
const ROOM = 300;
/** Dưới khối cuối còn chừng này để ghép tiếp, và để thùng rác không đè lên khối. */
const BELOW = 170;
/** Phông phải có trước, vì Blockly đo bề rộng chữ đúng một lần khi vẽ khối. */
const FONT = document.fonts.load('600 16px "Be Vietnam Pro"').catch(() => undefined);

export default function BlockEditor({ blocks, object, start, code, onChange, onShown }: { blocks: readonly string[]; object: string | undefined; start: unknown; code: string; onChange(program: BlockProgram): void; /** Khung ghép khối đã có đủ khối. */ onShown(): void }) {
  const holder = useRef<HTMLDivElement>(null), changed = useRef(onChange), shown = useRef(onShown), initial = useRef(start);
  useEffect(() => { changed.current = onChange; }, [onChange]);
  useLayoutEffect(() => {
    let left = false, close = (): void => undefined;
    void FONT.then(() => {
      if (left) return;
      registerBlocks();
      assignGroups();
      Object.assign(Blockly.Msg, BLOCKLY_TEXT);
      Blockly.Scrollbar.scrollbarThickness = 8;
      const area = holder.current!, workspace = Blockly.inject(area, {
        toolbox: buildToolbox(blocks as readonly BlockName[], object), theme: blocklyTheme(), renderer: 'zelos', media: '/blockly/', sounds: false, trashcan: true, maxTrashcanContents: 0,
        zoom: { controls: false, wheel: false, pinch: true, startScale: area.clientWidth < 500 ? 0.62 : 0.86, minScale: 0.5, maxScale: 1.4 }, move: { scrollbars: true, drag: true, wheel: true },
      });
      // Bài có khối dài thì cột khối rộng, nên khung phải rộng theo để còn chỗ ghép.
      area.style.setProperty('--blocks-width', `${Math.round((workspace.getFlyout()?.getWidth() ?? 0) + ROOM)}px`);
      // Bản nháp có thể hỏng hoặc dùng khối mà bài này không còn: khi đó bắt đầu lại từ khung trống.
      if (initial.current) try { Blockly.serialization.workspaces.load(initial.current as Record<string, unknown>, workspace); } catch { workspace.clear(); }
      const report = (): void => changed.current({ workspace: Blockly.serialization.workspaces.save(workspace), code: generateCode(workspace), count: countOf(workspace) });
      // Màn hẹp thì khung cao theo cột khối và theo chương trình đang ghép, xem --blocks-height trong css.
      const grow = (): void => {
        const { scale } = workspace, column = workspace.getFlyout()?.getWorkspace(), listed = column?.getMetricsManager().getContentMetrics(), used = workspace.getMetricsManager().getContentMetrics(), below = used.height ? used.top + used.height - Math.min(0, used.top) : 0;
        area.style.setProperty('--blocks-height', `${Math.round(Math.max((listed?.height ?? 0) + 40, below + BELOW * scale))}px`);
      };
      workspace.addChangeListener((event) => { if (!event.isUiEvent) { report(); if (!workspace.isDragging()) grow(); } });
      const quiet = blockSounds(workspace);
      report();
      grow();
      shown.current();
      const size = new ResizeObserver(() => Blockly.svgResize(workspace)), theme = new MutationObserver(() => workspace.setTheme(blocklyTheme()));
      size.observe(area);
      theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });
      close = () => { size.disconnect(); theme.disconnect(); quiet(); workspace.dispose(); };
    });
    return () => { left = true; close(); };
  }, [blocks, object]);
  return (
    <>
      <div ref={holder} className="bot-blocks" />
      <details className="bot-generated"><summary><Icon name="chevronDown" size={18} />{TEXT.seeCode}</summary><pre>{code || TEXT.noCode}</pre></details>
    </>
  );
}
