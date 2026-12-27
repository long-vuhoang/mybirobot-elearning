import type { Widget } from 'contracts';
import type { Verdict } from 'ui';

/** Mỗi hình nhận tham số, giá trị và hàm báo đổi. Hình không biết gì về bài học. */
export interface WidgetProps<T extends Widget['type']> {
  params: Extract<Widget, { type: T }>;
  value: number;
  onChange(value: number): void;
}
/** Hình mà học sinh trả lời bằng cách bấm vào nó, hoặc hình đổi theo lựa chọn. */
export interface ChoiceWidgetProps<T extends Widget['type']> {
  params: Extract<Widget, { type: T }>;
  options: string[];
  choice: number | null;
  verdict: Verdict;
  onPick(choice: number): void;
}
