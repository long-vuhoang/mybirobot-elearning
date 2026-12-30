/** Từ họ tên ra tên đăng nhập, luật 6 ở docs/13. */
import { randomInt } from 'node:crypto';

/** Hai cách mã hóa dấu tiếng Việt nhìn giống hệt nhau, và ô Excel hay thừa khoảng trắng. Đưa về một dạng trước khi so hay lưu. */
export const tidy = (text: string): string => text.normalize('NFC').trim().replace(/\s+/g, ' ');

/** Bỏ dấu, viết thường, chỉ giữ chữ cái và số. Chữ đ không có dạng tách dấu nên phải đổi riêng. */
export const plain = (text: string): string => text.normalize('NFD').toLowerCase().replaceAll('đ', 'd').replace(/[^a-z0-9]/g, '');

/** Màn Đăng nhập nhận tới 64 chữ, chừa chỗ cho phần số. */
const NAME_MOST = 40, INITIALS_MOST = 10;
/** Số ngắn cho dễ nhớ. Cứ trùng chừng này lần thì thêm một chữ số, nên bao giờ cũng tìm được tên trống. */
const DIGITS = 2, TRIES = 5;

/** Tên, chữ cái đầu của họ và tên đệm, rồi số ngẫu nhiên: Vũ Hoàng Long thành longvh20. Không có tên lớp, nên lên lớp hay chuyển lớp vẫn đúng.
 *  taken là mọi tên đã dùng trong trường. pick(n) cho một số từ 0 tới n - 1. */
export function usernameOf(displayName: string, taken: ReadonlySet<string>, pick: (below: number) => number = randomInt): string {
  const words = tidy(displayName).split(' ').map(plain).filter(Boolean), initials = words.slice(0, -1).map((word) => word[0]).join('').slice(0, INITIALS_MOST);
  // Họ tên không có chữ Latinh nào thì gọi chung là hs, tức học sinh.
  const name = (words.at(-1) ?? 'hs').slice(0, NAME_MOST);
  for (let nth = 0; ; nth++) {
    const digits = DIGITS + Math.floor(nth / TRIES), username = `${name}${initials}${String(pick(10 ** digits)).padStart(digits, '0')}`;
    if (!taken.has(username)) return username;
  }
}
