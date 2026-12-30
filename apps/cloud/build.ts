/** Dựng thư mục apps/cloud/dist/image để đóng thành container: npm run build:cloud
 *  Chép từng thứ cần dùng, không chép cả kho rồi bỏ bớt: thứ gì mới thêm vào kho thì mặc định không lọt vào ảnh.
 *  API tìm nội dung theo đường dẫn tính từ chính nó, nên trong ảnh giữ đúng cách xếp thư mục của kho. */
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), OUT = join(ROOT, 'apps/cloud/dist/image'), APP = join(OUT, 'app');
/** Lời giải thích soạn bài và công cụ kiểm tra không cần lúc chạy. Ngân hàng câu ôn thì cần: máy chủ chấm bằng nó. */
const NOT_NEEDED = /\.(md|mjs)$/;

rmSync(OUT, { recursive: true, force: true });
await build({
  configFile: false, logLevel: 'error', ssr: { noExternal: true, external: ['@node-rs/argon2'], target: 'node' },
  build: { ssr: join(ROOT, 'apps/api/src/server.ts'), outDir: join(APP, 'apps/api/dist'), target: 'node24', sourcemap: true, minify: false, rollupOptions: { output: { entryFileNames: 'server.mjs', inlineDynamicImports: true } } },
});
const copy = (path: string): void => { const to = join(APP, path); mkdirSync(dirname(to), { recursive: true }); cpSync(join(ROOT, path), to, { recursive: true, filter: (one) => !NOT_NEEDED.test(one) }); };
for (const path of ['content', 'policies', 'apps/api/db/schema.sql', 'packages/mybirobot-sdk/package.json']) copy(path);
for (const name of ['Dockerfile', 'package.json', 'package-lock.json']) cpSync(join(ROOT, 'apps/cloud/image', name), join(OUT, name));
