import { cos, sin, wrap } from 'lab2d';

/** Hàm lượng giác của các trình duyệt và của Node lệch nhau ở chữ số cuối, đủ làm kết quả học khác đi.
 *  Nơi nào chạy hàm phần thưởng của học sinh cũng phải gọi trước, cả Worker lẫn máy chấm, nếu không số sao hai bên lệch nhau. */
export function shareTrig(): void {
  Math.sin = (x) => sin(wrap(x));
  Math.cos = (x) => cos(wrap(x));
}
