/** Thanh kéo của từng loại hình. Trình phát bài và bộ kiểm tra nội dung dùng chung. */
import type { Widget } from './types.ts';

/** Mọi loại hình. Thiếu hoặc thừa một loại thì typecheck báo lỗi. */
const KINDS: Record<Widget['type'], true> = { none: true, image: true, armCompare: true, armSlider: true, armAngle: true, formula: true, robotJoint: true, seesaw: true, gears: true, spring: true, lean: true, joint: true, score: true, qline: true, route: true, relation: true };
export const WIDGET_TYPES = Object.keys(KINDS) as Widget['type'][];

export interface SliderRange { from: number; min: number; max: number; step: number }

/** null nếu hình không kéo được. */
export function sliderOf(widget: Widget): SliderRange | null {
  switch (widget.type) {
    case 'armSlider': case 'seesaw': case 'lean': return { from: widget.fromCm, min: widget.minCm, max: widget.maxCm, step: widget.stepCm };
    case 'armAngle': return { from: widget.fromDeg, min: 0, max: 180, step: widget.stepDeg };
    case 'joint': return { from: widget.fromDeg, min: widget.minDeg, max: widget.maxDeg, step: widget.stepDeg };
    case 'gears': return { from: widget.fromTeeth, min: widget.minTeeth, max: widget.maxTeeth, step: widget.stepTeeth };
    case 'spring': case 'score': return { from: widget.from, min: widget.min, max: widget.max, step: widget.step };
    case 'qline': return { from: 0, min: 0, max: widget.maxRuns, step: 1 };
    case 'relation': return { from: widget.input.from, min: widget.input.min, max: widget.input.max, step: widget.input.step };
    default: return null;
  }
}
