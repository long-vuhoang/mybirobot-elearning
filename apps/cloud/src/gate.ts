/** Cửa vào của mọi yêu cầu /api, và của những đường dẫn không có tệp. Tệp có thật thì Cloudflare tự phát, không qua đây. */
interface Limiter { limit(by: { key: string }): Promise<{ success: boolean }> }
export interface Env {
  API: { idFromName(name: string): unknown; get(id: unknown, options?: { locationHint: string }): { fetch(request: Request): Promise<Response> } };
  /** Máy chấm. Không có thì bài nộp vẫn nhận, chờ chấm sau. */
  GRADER?: { idFromName(name: string): unknown; get(id: unknown, options?: { locationHint: string }): { wake(): Promise<void> } };
  /** Các tệp của web. */
  ASSETS: { fetch(request: Request): Promise<Response> };
  /** Đăng nhập tốn CPU nhất vì phải băm mật khẩu. */
  LOGIN_LIMIT?: Limiter;
  API_LIMIT?: Limiter;
  /** Địa chỉ PostgreSQL, có mật khẩu. Đặt bằng lệnh, không nằm trong kho. */
  DATABASE_URL?: string;
  SHOW_DRAFTS?: string;
}

/** Đúng khuôn ApiError của contracts, để web hiện được câu này. */
const fail = (status: number, code: string, message: string, more: Record<string, string> = {}): Response => new Response(JSON.stringify({ error: { code, message } }), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...more } });
/** Web coi 5xx là chưa kết nối được: giữ bài trong máy và tự gửi lại. */
export const unavailable = (): Response => fail(503, 'INTERNAL', 'Máy chủ đang khởi động. Chờ vài giây rồi thử lại nhé.', { 'retry-after': '5' });

/** Nộp bài, hoặc hỏi lại bài đang chờ chấm. Hỏi lại cũng đánh thức, phòng khi lần gọi lúc nộp bị lỡ. */
const NEEDS_GRADER = /^\/api\/v1\/me\/(lessons\/[^/]+\/submissions|submissions\/[^/]+)$/;

export async function answer(request: Request, env: Env, ctx: { waitUntil(work: Promise<unknown>): void }): Promise<Response> {
  const { pathname } = new URL(request.url);
  if (!pathname.startsWith('/api/')) {
    // Màn nào cũng là trang chủ. Nhưng tệp thiếu thì phải là 404: trả trang chủ ở /assets thì trình duyệt giữ nhầm nó cả năm, theo luật trong _headers.
    const page = (request.method === 'GET' || request.method === 'HEAD') && (request.headers.get('accept') ?? '').includes('text/html');
    return page ? env.ASSETS.fetch(new Request(new URL('/', request.url), { method: request.method, headers: request.headers })) : fail(404, 'NOT_FOUND', 'Không có đường dẫn này.');
  }
  // Cả trường ra mạng bằng một địa chỉ, nên hạn mức phải rộng cho 500 em. Dò mật khẩu từng tài khoản thì API tự chặn.
  const who = request.headers.get('cf-connecting-ip') ?? 'chung', limiter = pathname === '/api/v1/auth/login' ? env.LOGIN_LIMIT : env.API_LIMIT;
  if (limiter && !(await limiter.limit({ key: who })).success) return fail(429, 'RATE_LIMITED', 'Có quá nhiều yêu cầu từ mạng này. Chờ một phút rồi thử lại nhé.', { 'retry-after': '60' });
  try {
    // Một container duy nhất. Gợi ý đặt ở châu Á, cho gần học sinh và cơ sở dữ liệu.
    const response = await env.API.get(env.API.idFromName('api'), { locationHint: 'apac' }).fetch(request);
    // Không chờ máy chấm: em nhận câu trả lời ngay, máy chấm bật sau lưng.
    if (response.ok && env.GRADER && NEEDS_GRADER.test(pathname)) ctx.waitUntil(env.GRADER.get(env.GRADER.idFromName('grader'), { locationHint: 'apac' }).wake().catch(() => undefined));
    return response;
  } catch { return unavailable(); }
}
