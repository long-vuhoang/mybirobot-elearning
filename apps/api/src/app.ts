/** Ứng dụng HTTP: gắn các nhóm đường dẫn, đổi lỗi thành ApiError, ghi log. Không tự mở cổng, để kiểm thử gọi thẳng được. */
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { accountRoutes } from './account.ts';
import { adminRoutes } from './admin.ts';
import type { Content } from './content.ts';
import type { Sql } from './db.ts';
import { Failure } from './failure.ts';
import { learningRoutes } from './learning.ts';
import { MAX_PICTURE, pollRoutes } from './polls.ts';
import { reviewRoutes } from './reviewing.ts';
import { robotRoutes } from './robot.ts';
import { surveyRoutes } from './surveys.ts';

/** Một dòng log. Không có mật khẩu, họ tên, tên đăng nhập hay nội dung gửi lên, theo docs/02. */
export interface LogLine { id: string; method: string; path: string; status: number; ms: number; error?: string }

/** Bài ghép vài trăm khối vẫn lọt. */
const MAX_BODY = 256 * 1024;

export function createApp(sql: Sql, content: Content, log: (line: LogLine) => void): Hono {
  const app = new Hono();
  app.use(async (c, next) => {
    const id = crypto.randomUUID(), began = performance.now();
    c.header('x-request-id', id);
    // Dữ liệu riêng của từng học sinh, máy trường dùng chung: không nơi nào được giữ lại.
    c.header('cache-control', 'no-store');
    await next();
    const unexpected = c.error && !(c.error instanceof Failure) ? c.error : undefined;
    // Chỉ ghi loại lỗi và mã lỗi. Câu lỗi của PostgreSQL có thể kèm dữ liệu.
    log({ id, method: c.req.method, path: c.req.path, status: c.res.status, ms: Math.round(performance.now() - began), ...(unexpected && { error: [unexpected.name, (unexpected as { code?: string }).code].filter(Boolean).join(' ') }) });
  });
  const limit = (maxSize: number) => bodyLimit({ maxSize, onError: (c) => c.json(new Failure('INVALID', 'Dữ liệu gửi lên quá lớn.').toBody(), 413) }), usual = limit(MAX_BODY), forPicture = limit(MAX_PICTURE);
  app.use((c, next) => (/\/school\/polls\/[^/]+\/picture$/.test(c.req.path) ? forPicture : usual)(c, next));
  // Nơi chạy hỏi xem API còn sống không. Mất cơ sở dữ liệu thì vẫn trả lời, để biết là hỏng ở đâu. Không có gì về người dùng nên ai hỏi cũng được.
  app.get('/api/v1/health', async (c) => { const database = await sql`select 1`.then(() => true, () => false); return c.json({ database }, database ? 200 : 503); });
  app.route('/api/v1', accountRoutes(sql));
  app.route('/api/v1', learningRoutes(sql, content));
  app.route('/api/v1', reviewRoutes(sql, content));
  app.route('/api/v1', robotRoutes(sql, content));
  app.route('/api/v1', surveyRoutes(sql, content));
  app.route('/api/v1', pollRoutes(sql, content));
  app.route('/api/v1', adminRoutes(sql, content));
  app.notFound((c) => c.json(new Failure('NOT_FOUND', 'Không có đường dẫn này.').toBody(), 404));
  app.onError((error, c) => {
    const failure = error instanceof Failure ? error : new Failure('INTERNAL', 'Máy chủ đang gặp trục trặc. Lát nữa thử lại nhé.');
    return c.json(failure.toBody(), failure.status);
  });
  return app;
}
