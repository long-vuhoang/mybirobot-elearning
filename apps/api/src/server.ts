/** Mở cổng cho API: npm run api. Cần DATABASE_URL. PORT mặc định 3001. SHOW_DRAFTS=1 cho hiện chương chưa đủ nội dung, như bản duyệt. HOST mặc định chỉ nhận từ chính máy này. */
import { serve } from '@hono/node-server';
import { createApp } from './app.ts';
import { openContent } from './content.ts';
import { connect } from './db.ts';

const print = (line: object): void => { process.stdout.write(`${JSON.stringify(line)}\n`); };
const url = process.env.DATABASE_URL;
if (!url) { print({ error: 'Thiếu DATABASE_URL.' }); process.exit(1); }

const sql = connect(url);
const app = createApp(sql, openContent({ drafts: process.env.SHOW_DRAFTS === '1' }), print);
/** Đường từ Worker tới container của Cloudflare lỗi với câu trả lời không có thân: yêu cầu kế tiếp bị đứt, hoặc câu trả lời bị giữ lại (github.com/cloudflare/workerd/issues/7597).
 *  Nên khi Worker gọi thì gửi kèm một chữ, và Worker bỏ nó đi. Phía kia ở apps/cloud/src/keeper.ts. */
const answer = async (request: Request): Promise<Response> => {
  const response = await app.fetch(request);
  if (response.body || request.headers.get('x-no-empty') !== '1') return response;
  const headers = new Headers(response.headers);
  headers.set('x-empty-status', String(response.status));
  return new Response('-', { headers });
};
const server = serve({ fetch: answer, port: Number(process.env.PORT ?? 3001), hostname: process.env.HOST ?? '127.0.0.1' }, ({ address, port }) => print({ listening: `${address}:${port}` }));

/** Nơi chuyển yêu cầu tới (Worker, proxy) giữ sẵn kết nối để dùng lại. Node mặc định đóng sau 5 giây, có thể đóng đúng khi một yêu cầu đang tới. Để bên gọi luôn là bên đóng trước. */
if ('keepAliveTimeout' in server) server.keepAliveTimeout = 120_000;

/** Trả lời nốt những yêu cầu đang dở rồi mới tắt. Kết nối nào xong việc thì đóng luôn, nếu không là chờ bên gọi đóng mãi. */
const stop = (): void => {
  const closeIdle = (): void => { if ('closeIdleConnections' in server) server.closeIdleConnections(); };
  server.close(() => { void sql.end({ timeout: 5 }).then(() => process.exit(0)); });
  closeIdle(); setInterval(closeIdle, 100);
};
for (const signal of ['SIGTERM', 'SIGINT'] as const) process.once(signal, stop);
