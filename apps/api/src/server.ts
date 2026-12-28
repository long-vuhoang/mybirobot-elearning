/** Mở cổng cho API: npm run api. Cần DATABASE_URL. PORT mặc định 3001. SHOW_DRAFTS=1 cho hiện chương chưa đủ nội dung, như bản duyệt. HOST mặc định chỉ nhận từ chính máy này. */
import { serve } from '@hono/node-server';
import { createApp } from './app.ts';
import { openContent } from './content.ts';
import { connect } from './db.ts';

const print = (line: object): void => { process.stdout.write(`${JSON.stringify(line)}\n`); };
const url = process.env.DATABASE_URL;
if (!url) { print({ error: 'Thiếu DATABASE_URL.' }); process.exit(1); }

const sql = connect(url);
const server = serve({ fetch: createApp(sql, openContent({ drafts: process.env.SHOW_DRAFTS === '1' }), print).fetch, port: Number(process.env.PORT ?? 3001), hostname: process.env.HOST ?? '127.0.0.1' }, ({ address, port }) => print({ listening: `${address}:${port}` }));

/** Trả lời nốt những yêu cầu đang dở rồi mới tắt. */
const stop = (): void => { server.close(() => { void sql.end({ timeout: 5 }).then(() => process.exit(0)); }); };
for (const signal of ['SIGTERM', 'SIGINT'] as const) process.once(signal, stop);
