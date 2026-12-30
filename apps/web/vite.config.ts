import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { contentPlugin } from './content-plugin.ts';

/** CSP của trang chính, chép từ docs/02. Máy chủ thật phải gửi đúng chuỗi này. */
const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'";
/** Worker chạy code học sinh: được dịch code, không được gọi mạng hay tải thêm mã. Máy chủ thật gửi chuỗi này cho mọi tệp trong /student/. */
const STUDENT_CSP = "default-src 'none'; script-src 'unsafe-eval'; connect-src 'none'";
/** Worker mô phỏng: MuJoCo tự sinh hàm bằng new Function nên cần 'unsafe-eval'. Chỉ mở ở Worker này, nơi không có code học sinh, trang chính vẫn cấm.
 *  Máy chủ thật gửi chuỗi này cho mọi tệp trong /simulation/. */
const SIMULATION_CSP = "default-src 'none'; script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval'; connect-src 'self'";
const policyOf = (url = ''): string => (url.startsWith('/student/') ? STUDENT_CSP : url.startsWith('/simulation/') ? SIMULATION_CSP : CSP);

/** Máy chủ xem thử gửi CSP như máy chủ thật. Không dùng preview.headers vì nó ghi đè lên mọi tệp, kể cả Worker. */
const csp: Plugin = {
  name: 'mybirobot-csp',
  configurePreviewServer(server) {
    server.middlewares.use((request, response, next) => {
      response.setHeader('Content-Security-Policy', policyOf(request.url));
      next();
    });
  },
};

/** Tệp _headers cho Cloudflare, nơi đặt cả bản demo lẫn bản nối máy chủ. Hai luật cùng khớp thì Cloudflare ghép giá trị lại, và trình duyệt áp cả hai CSP cùng lúc.
 *  Vì vậy hai thư mục Worker phải gỡ CSP chung ra (dấu !) rồi mới đặt CSP riêng, và phải đứng sau luật chung. */
const FOREVER = '  Cache-Control: public, max-age=31536000, immutable';
const own = (policy: string): string[] => ['  ! Content-Security-Policy', `  Content-Security-Policy: ${policy}`, FOREVER];
const PAGES_HEADERS = [
  // Không để máy tìm kiếm lưu lại: bản demo thì chưa công bố, bản cho trường thì ngoài màn đăng nhập không có gì để tìm. Một năm tới trình duyệt chỉ vào bằng HTTPS.
  '/*', `  Content-Security-Policy: ${CSP}`, '  X-Content-Type-Options: nosniff', '  Referrer-Policy: same-origin', '  X-Robots-Tag: noindex', '  Strict-Transport-Security: max-age=31536000',
  '/student/*', ...own(STUDENT_CSP), '/simulation/*', ...own(SIMULATION_CSP),
  // Tên tệp có mã băm hoặc số phiên bản, đổi nội dung là ra địa chỉ mới.
  '/assets/*', FOREVER, '/content/*', FOREVER, '',
].join('\n');
const pagesHeaders: Plugin = { name: 'mybirobot-pages', generateBundle() { this.emitFile({ type: 'asset', fileName: '_headers', source: PAGES_HEADERS }); } };

/** Mọi địa chỉ có thể nằm trên thanh địa chỉ. Kéo thả thư mục lên Cloudflare thì nơi đó không biết đây là web một trang: tải lại /playground sẽ nhận một trang rỗng không ghi kiểu, và Safari hỏi có muốn tải tệp "playground" về không.
 *  Đặt sẵn một bản index.html cho từng địa chỉ thì đăng lên đâu cũng mở được. */
const GAMES = ['race', 'hop', 'gap', 'skate', 'ball', 'slope', 'terrain'];
const lessonIds = (): string[] => ['lop5', 'thcs', 'thpt'].flatMap((level) => (JSON.parse(readFileSync(new URL(`../../content/course.${level}.json`, import.meta.url), 'utf8')) as { chapters: { lessons: { id: string }[] }[] }).chapters.flatMap(({ lessons }) => lessons.map(({ id }) => id)));
const pagePaths = (courseIds: readonly string[]): string[] => ['dang-nhap', 'chao', 'huong-dan', 'lo-trinh', 'xep-hang', 'tai-khoan', 'quan-tri', 'quan-tri/nhap', 'quan-tri/lop', 'quan-tri/nhat-ky', 'quan-tri/phieu', 'quan-tri/phieu/moi', 'quan-tri/hieu-qua', 'quan-tri/hieu-qua/y-kien', 'playground', ...['trang-tri', 'lap-robot', 'tro-choi', ...GAMES.flatMap((id) => [`choi/${id}`, `xep-hang/${id}`])].map((path) => `playground/${path}`), ...courseIds.flatMap((id) => ['', '/ket-qua', '/xong'].map((end) => `hoc/${id}${end}`))];
const pagesFiles: Plugin = {
  name: 'mybirobot-pages-files', enforce: 'post',
  generateBundle(_, bundle) {
    const page = bundle['index.html'];
    if (page?.type !== 'asset') throw new Error('Chưa có index.html để chép cho từng địa chỉ');
    for (const path of pagePaths(lessonIds())) this.emitFile({ type: 'asset', fileName: `${path}.html`, source: page.source });
  },
};

/** Bản may-chu và bản phát hành gọi API cùng địa chỉ với trang, như khi triển khai thật. */
const proxy = { '/api': process.env.API_URL ?? 'http://127.0.0.1:3001' };

export default defineConfig(({ mode }) => ({
  plugins: [react(), csp, ...(mode === 'development' ? [] : [pagesHeaders]), ...(mode === 'duyet' ? [pagesFiles] : []), contentPlugin(fileURLToPath(new URL('../../content', import.meta.url)))],
  server: { proxy },
  preview: { proxy },
  worker: {
    format: 'es',
    // Hai loại Worker có CSP riêng nên nằm ở thư mục riêng: student-* chạy code học sinh, simulation chạy MuJoCo.
    rollupOptions: { output: { entryFileNames: ({ name }) => `${/^(student|simulation)\b/.exec(name)?.[1] ?? 'assets'}/[name]-[hash].js` } },
  },
  // Không nhúng tệp nhỏ thành data: vì CSP chỉ cho phông từ 'self'.
  build: { target: 'es2022', assetsInlineLimit: 0 },
  // Hai gói này tự tìm tệp .wasm nằm cạnh mình, nên không được gộp trước.
  optimizeDeps: { exclude: ['@mujoco/mujoco', 'onnxruntime-web'] },
}));
