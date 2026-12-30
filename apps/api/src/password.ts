/** Mật khẩu băm bằng Argon2id, với mức mặc định của thư viện: 19 MiB bộ nhớ, 2 lượt. */
import { randomInt } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';

export const MIN_PASSWORD = 8;
/** Chặn trước khi băm, để không ai gửi mật khẩu vài triệu chữ làm máy chủ bận. */
export const MAX_PASSWORD = 200;

export const hashPassword = (password: string): Promise<string> => hash(password);

/** Không có 0, O, 1, l dễ nhầm khi chép từ giấy. Cũng không có nguyên âm, d và w: bộ gõ Telex hay VNI đang bật thì các chữ đó biến thành chữ có dấu, học sinh gõ đúng mà vẫn sai. */
const EASY = 'bcfghjkmnpqrstvxz23456789';
/** Mật khẩu nhà trường phát, luật 7 ở docs/13. Phải đổi ở lần đăng nhập đầu. */
export const firstPassword = (): string => Array.from({ length: MIN_PASSWORD }, () => EASY[randomInt(EASY.length)]).join('');

/** Mã băm của một mật khẩu không ai biết. */
const nobody = hash(crypto.randomUUID());
/** stored là null khi không có tài khoản. Vẫn băm một lần, nếu không thì trả lời nhanh hơn là lộ ra tên đăng nhập không có thật. */
export async function isPassword(stored: string | null, password: string): Promise<boolean> {
  const right = await verify(stored ?? (await nobody), password);
  return right && stored !== null;
}
