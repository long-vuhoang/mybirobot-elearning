/** Bảng đăng ký hình. Thêm hình mới: thêm kiểu vào contracts, viết một tệp ở đây, thêm một dòng vào WIDGETS. */
import { sliderOf } from 'contracts/slider';
import type { Step, Widget } from 'contracts';
import type { ComponentType } from 'react';
import { ArmAngle } from './ArmAngle.tsx';
import { ArmCompare } from './ArmCompare.tsx';
import { ArmSlider } from './ArmSlider.tsx';
import { Corridor } from './Corridor.tsx';
import { Formula } from './Formula.tsx';
import { Gears } from './Gears.tsx';
import { Joint } from './Joint.tsx';
import { Lean } from './Lean.tsx';
import { Picture } from './Picture.tsx';
import { Relation } from './Relation.tsx';
import { RobotJoint } from './RobotJoint.tsx';
import { Route } from './Route.tsx';
import { Score } from './Score.tsx';
import { Seesaw } from './Seesaw.tsx';
import { Spring } from './Spring.tsx';
import { TEXT } from './text.ts';
import type { WidgetProps } from './types.ts';
import './widgets.css';

/** Thiếu một loại hình ở đây thì `npm run typecheck` báo lỗi. */
const WIDGETS: { [T in Widget['type']]: ComponentType<WidgetProps<T>> | null } = {
  none: null,
  image: Picture,
  armCompare: ArmCompare,
  armSlider: ArmSlider,
  armAngle: ArmAngle,
  formula: Formula,
  robotJoint: RobotJoint,
  seesaw: Seesaw,
  gears: Gears,
  spring: Spring,
  lean: Lean,
  joint: Joint,
  score: Score,
  qline: Corridor,
  route: Route,
  relation: Relation,
};

export function StepWidget({ widget, ...rest }: { widget: Widget } & Omit<WidgetProps<Widget['type']>, 'params'>) {
  // Bảng trên bảo đảm mỗi loại đi với đúng thành phần của nó, nhưng TypeScript không nối được hai vế.
  const Shape = WIDGETS[widget.type] as ComponentType<WidgetProps<Widget['type']>> | null;
  return Shape && <Shape params={widget} {...rest} />;
}

/** Hình tự vẽ các lựa chọn, nên trình phát bài không vẽ thêm hàng nút. */
export const drawsOptions = (widget: Widget): boolean => widget.type === 'armCompare';

/** Dòng hướng dẫn dưới câu hỏi. */
export function noteFor({ widget, answer }: Step): string {
  if ('min' in answer) return widget.type === 'armSlider' ? TEXT.dragNote : widget.type === 'score' ? TEXT.weightNote : TEXT.slideNote;
  if (sliderOf(widget)) return TEXT.dragThenPickNote;
  return widget.type === 'robotJoint' ? TEXT.jointNote : TEXT.pickNote;
}
