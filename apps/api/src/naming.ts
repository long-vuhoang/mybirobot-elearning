/** Từ họ tên và lớp ra tên đăng nhập. Hàm thuần, luật 6 ở docs/13. */

/** Hai cách mã hóa dấu tiếng Việt nhìn giống hệt nhau, và ô Excel hay thừa khoảng trắng. Đưa về một dạng trước khi so hay lưu. */
export const tidy = (text: string): string => text.normalize('NFC').trim().replace(/\s+/g, ' ');

/** Bỏ dấu, viết thường, chỉ giữ chữ cái và số. Chữ đ không có dạng tách dấu nên phải đổi riêng. */
export const plain = (text: string): string => text.normalize('NFD').toLowerCase().replaceAll('đ', 'd').replace(/[^a-z0-9]/g, '');

/** Màn Đăng nhập nhận tới 64 chữ, chừa chỗ cho dấu chấm và số thứ tự. */
const NAME_MOST = 40, CLASS_MOST = 16;

/** Tên đệm cuối và tên, rồi tới lớp: Nguyễn Hà My lớp 8A thành hamy.8a. Không có tên đệm thì chỉ lấy tên, chứ không lấy họ.
 *  taken là mọi tên đã dùng trong trường. Trùng thì thêm số: hamy2.8a. */
export function usernameOf(displayName: string, className: string, taken: ReadonlySet<string>): string {
  const words = tidy(displayName).split(' '), called = words.length > 1 ? words.slice(1).slice(-2) : words;
  // Họ tên không có chữ Latinh nào thì gọi chung là hs, tức học sinh.
  const name = plain(called.join('')).slice(0, NAME_MOST) || 'hs', room = plain(className).slice(0, CLASS_MOST);
  for (let nth = 1; ; nth++) {
    const username = `${name}${nth > 1 ? nth : ''}.${room}`;
    if (!taken.has(username)) return username;
  }
}
