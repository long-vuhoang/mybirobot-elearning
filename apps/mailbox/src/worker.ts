/** Chạy trên Cloudflare: phát bản demo, và chuyển góp ý thành thư. Không lưu gì, không ghi nội dung góp ý ra log. */
import { compose, MAX_BYTES, readFeedback } from './letter.ts';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  LIMIT?: { limit(by: { key: string }): Promise<{ success: boolean }> };
  /** Địa chỉ đoạn mã gửi thư trong tài khoản Google, xem google/gui-thu.gs. Là bí mật, đặt bằng lệnh, không nằm trong kho. */
  MAIL_URL?: string;
}
const say = (status: number): Response => new Response(null, { status, headers: { 'cache-control': 'no-store' } });

const PATIENCE_MS = 15_000;
/** Trả về lý do hỏng, null là đã gửi. Google báo lỗi bằng một trang chữ với mã 200, nên phải đọc đúng chữ "ok" mới tính là gửi được. */
async function send(url: string | undefined, letter: { subject: string; text: string }): Promise<string | null> {
  if (!url) return 'chưa đặt MAIL_URL';
  try {
    const answer = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(letter), signal: AbortSignal.timeout(PATIENCE_MS) });
    if (!answer.ok) return `Google trả ${answer.status}`;
    return (await answer.text()).trim() === 'ok' ? null : 'Google không nhận';
  } catch (error) { return (error as Error).name; }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname, host } = new URL(request.url);
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (pathname !== '/api/v1/feedback') return say(404);
    if (request.method !== 'POST') return say(405);
    // Trình duyệt luôn ghi trang gửi. Trang khác gửi hộ thì bỏ.
    const origin = request.headers.get('origin');
    if (!origin || new URL(origin).host !== host) return say(403);
    if (env.LIMIT && !(await env.LIMIT.limit({ key: request.headers.get('cf-connecting-ip') ?? 'chung' })).success) return say(429);
    const body = await request.text(), feedback = body.length <= MAX_BYTES ? readFeedback(body) : null;
    if (!feedback) return say(400);
    const trouble = await send(env.MAIL_URL, compose(feedback));
    if (trouble) {
      // Chỉ ghi vì sao hỏng, không ghi nội dung góp ý hay địa chỉ bí mật.
      // biome-ignore lint/suspicious/noConsole: Cloudflare chỉ nhận log qua console
      console.error(JSON.stringify({ mail: 'hỏng', why: trouble }));
      return say(502);
    }
    return say(204);
  },
};
