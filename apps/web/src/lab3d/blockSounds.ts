/** Tiếng của khối lệnh, đi theo tay học sinh: kéo thì xẹt theo quãng đường, thả vào nhau thì khớp, gỡ ra thì bóc, bỏ thùng rác thì vò giấy. */
import { Blockly } from 'blockly-bridge';
import { joinSound, partSound, scratchSound, trashSound } from '../celebrate/index.ts';

/** Kéo đi chừng này px thì một nhát xẹt, và hai nhát cách nhau ít nhất chừng này. Đứng tay thì im, kéo nhanh thì dày hơn. */
const STROKE_PX = 34, STROKE_MS = 75;
/** Một lần thả sinh nhiều sự kiện liền nhau, ví dụ khối dưới tự nối lại. Chỉ kêu một tiếng. */
const ONE_EVENT_MS = 90;

/** Gắn vào một khung ghép khối. Trả về hàm gỡ. */
export function blockSounds(workspace: Blockly.WorkspaceSvg): () => void {
  let dragging = false, strokes = 0, far = 0, last: { x: number; y: number } | null = null, scratched = 0, said = 0, touched = 0;
  const once = (sound: () => void): void => { const now = performance.now(); if (now - said < ONE_EVENT_MS) return; said = now; sound(); };
  const move = ({ clientX: x, clientY: y }: PointerEvent): void => {
    if (!dragging) return;
    if (last) far += Math.hypot(x - last.x, y - last.y);
    last = { x, y };
    const now = performance.now();
    if (far < STROKE_PX || now - scratched < STROKE_MS) return;
    far = 0; scratched = now;
    scratchSound(strokes++);
  };
  const hear = (event: Blockly.Events.Abstract): void => {
    const now = performance.now();
    if (event.type === Blockly.Events.BLOCK_DRAG) { dragging = !!(event as Blockly.Events.BlockDrag).isStart; last = null; far = 0; touched = now; return; }
    if (event.type === Blockly.Events.BLOCK_DELETE) { said = 0; once(trashSound); return; }
    // Mở lại bản nháp cũng sinh sự kiện ghép. Chỉ kêu khi chính tay học sinh vừa kéo.
    if (event.type !== Blockly.Events.BLOCK_MOVE || !(dragging || now - touched < 300)) return;
    const { oldParentId, newParentId } = event as Blockly.Events.BlockMove;
    if (newParentId && newParentId !== oldParentId) once(joinSound); else if (oldParentId && !newParentId) once(partSound);
  };
  workspace.addChangeListener(hear);
  window.addEventListener('pointermove', move, true);
  return () => { workspace.removeChangeListener(hear); window.removeEventListener('pointermove', move, true); };
}
