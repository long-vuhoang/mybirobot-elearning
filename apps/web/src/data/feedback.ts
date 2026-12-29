/** Gửi góp ý. Bản demo đặt trên Cloudflare có mã nhận ở cùng địa chỉ, xem apps/mailbox. Nơi nào chưa có mã đó thì trả về false. */
import type { Feedback } from 'contracts';

export async function sendFeedback(feedback: Feedback): Promise<boolean> {
  // Chỉ tính là xong khi đúng nơi nhận trả lời: máy chủ tĩnh có thể trả trang chính với mã 200 cho mọi địa chỉ.
  try { return (await fetch('/api/v1/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(feedback) })).status === 204; } catch { return false; }
}
