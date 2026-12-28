import type { Widget } from 'contracts';
import type { Verdict } from 'ui';

/** Mọi hình nhận cùng một bộ này và chỉ dùng phần mình cần. Hình không biết gì về bài học. */
export interface WidgetProps<T extends Widget['type']> {
  params: Extract<Widget, { type: T }>;
  /** Vị trí thanh kéo, với hình kéo được. */
  value: number;
  onChange(value: number): void;
  /** Lựa chọn của học sinh, với hình bấm được hoặc hình đổi theo lựa chọn. */
  options: string[];
  choice: number | null;
  verdict: Verdict;
  onPick(choice: number): void;
}
