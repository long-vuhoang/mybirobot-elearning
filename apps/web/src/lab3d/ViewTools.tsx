/** Khối xoay góc nhìn và hai nút lại gần, lùi ra. Cả khung robot không nhận thao tác kéo nào, nên vuốt lên nó là cuộn trang. */
import type { RefObject } from 'react';
import type { Scene3d } from './scene3d.ts';
import { TEXT } from './text.ts';

const STEP = 1.2;
export const ViewTools = ({ cube, scene, hidden }: { cube: RefObject<HTMLButtonElement | null>; scene(): Scene3d | null; hidden: boolean }) => (
  <div className="bot-look" hidden={hidden}>
    <button ref={cube} type="button" className="bot-cube" aria-label={TEXT.turnView} />
    <div><button type="button" aria-label={TEXT.closer} onClick={() => scene()?.zoom(1 / STEP)}>+</button><button type="button" aria-label={TEXT.farther} onClick={() => scene()?.zoom(STEP)}>−</button></div>
  </div>
);
