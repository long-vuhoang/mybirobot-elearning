/** Chạy trên Cloudflare: phát bản demo, và chuyển góp ý thành thư. Không lưu gì, không ghi nội dung góp ý ra log. */
import { compose, MAX_BYTES, readFeedback } from './letter.ts';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  MAIL: { send(letter: { from: string; to: string; subject: string; text: string }): Promise<unknown> };
  LIMIT?: { limit(by: { key: string }): Promise<{ success: boolean }> };
  FROM: string; TO: string;
}
const say = (status: number): Response => new Response(null, { status, headers: { 'cache-control': 'no-store' } });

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
    try { await env.MAIL.send({ from: env.FROM, to: env.TO, ...compose(feedback) }); } catch (error) {
      // Chỉ ghi mã lỗi của Cloudflare, ví dụ địa chỉ nhận chưa được xác nhận.
      // biome-ignore lint/suspicious/noConsole: Cloudflare chỉ nhận log qua console
      console.error(JSON.stringify({ mail: 'hỏng', code: (error as { code?: string }).code ?? (error as Error).name }));
      return say(502);
    }
    return say(204);
  },
};
