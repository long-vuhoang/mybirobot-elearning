/** Dựng ba thư mục trong apps/cloud/dist để đóng thành container: image là API, grader là máy chấm, sandbox là hộp chạy code. npm run build:cloud
 *  Thêm --tests thì ảnh máy chấm chạy các bài thử thay vì chấm bài, chỉ để thử trên máy.
 *  Chép từng thứ cần dùng, không chép cả kho rồi bỏ bớt: thứ gì mới thêm vào kho thì mặc định không lọt vào ảnh.
 *  API tìm nội dung theo đường dẫn tính từ chính nó, nên trong ảnh giữ đúng cách xếp thư mục của kho. */
import { appendFileSync, cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), DIST = join(ROOT, 'apps/cloud/dist'), OUT = join(DIST, 'image'), APP = join(OUT, 'app');
/** Lời giải thích soạn bài và công cụ kiểm tra không cần lúc chạy. Ngân hàng câu ôn thì cần: máy chủ chấm bằng nó. */
const NOT_NEEDED = /\.(md|mjs)$/;

rmSync(DIST, { recursive: true, force: true });
await build({
  configFile: false, logLevel: 'error', ssr: { noExternal: true, external: ['@node-rs/argon2'], target: 'node' },
  build: { ssr: join(ROOT, 'apps/api/src/server.ts'), outDir: join(APP, 'apps/api/dist'), target: 'node24', sourcemap: true, minify: false, rollupOptions: { output: { entryFileNames: 'server.mjs', inlineDynamicImports: true } } },
});
const copy = (path: string, app = APP, skip = NOT_NEEDED): void => { const to = join(app, path); mkdirSync(dirname(to), { recursive: true }); cpSync(join(ROOT, path), to, { recursive: true, filter: (one) => !skip.test(one) }); };
for (const path of ['content', 'policies', 'apps/api/db/schema.sql', 'packages/mybirobot-sdk/package.json']) copy(path);

/** Máy chấm chạy thẳng mã nguồn, nên chép đúng các gói nó dùng. Lời giải của SDK và kiểm thử thì để lại. */
const GRADER = join(DIST, 'grader', 'app'), PACKAGES = ['contracts', 'grading', 'lab2d', 'lessons', 'mybirobot-sdk', 'scoring', 'sim-core'], WITH_TESTS = process.argv.includes('--tests'), TESTS = WITH_TESTS ? /\.md$/ : /\.test\.(ts|mjs)$|\/solutions\.ts$|\/cloud-tests\.ts$|\.md$/;
for (const name of PACKAGES) for (const part of ['package.json', 'src', ...(name === 'sim-core' ? ['assets'] : [])]) copy(`packages/${name}/${part}`, GRADER, TESTS);
for (const path of ['apps/grader/src', 'apps/grader/dist/blocks.mjs', 'apps/grader/package.json', 'content/labs']) copy(path, GRADER, TESTS);
mkdirSync(join(DIST, 'sandbox'), { recursive: true });
cpSync(join(ROOT, 'apps/grader/dist/host.mjs'), join(DIST, 'sandbox/host.mjs'));

for (const [name, folder] of [['api', 'image'], ['grader', 'grader'], ['sandbox', 'sandbox']] as const) for (const file of readdirSync(join(ROOT, 'apps/cloud/images', name))) cpSync(join(ROOT, 'apps/cloud/images', name, file), join(DIST, folder, file));
if (WITH_TESTS) appendFileSync(join(DIST, 'grader/Dockerfile'), 'CMD ["node", "apps/grader/src/cloud-tests.ts"]\n');
