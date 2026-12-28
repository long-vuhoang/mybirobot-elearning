import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { contentPlugin } from './content-plugin.ts';

/** CSP của trang chính, chép từ docs/02. Máy chủ thật phải gửi đúng chuỗi này. */
const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'";
/** Worker chạy code học sinh: được dịch code, không được gọi mạng hay tải thêm mã. Máy chủ thật gửi chuỗi này cho mọi tệp trong /student/. */
const STUDENT_CSP = "default-src 'none'; script-src 'unsafe-eval'; connect-src 'none'";

/** Máy chủ xem thử gửi CSP như máy chủ thật. Không dùng preview.headers vì nó ghi đè lên mọi tệp, kể cả Worker. */
const csp: Plugin = {
  name: 'mybirobot-csp',
  configurePreviewServer(server) {
    server.middlewares.use((request, response, next) => {
      response.setHeader('Content-Security-Policy', request.url?.startsWith('/student/') ? STUDENT_CSP : CSP);
      next();
    });
  },
};

export default defineConfig({
  plugins: [react(), csp, contentPlugin(fileURLToPath(new URL('../../content', import.meta.url)))],
  worker: {
    format: 'es',
    // Worker chạy code học sinh có tên bắt đầu bằng student-, và nằm riêng để máy chủ gắn đúng CSP.
    rollupOptions: { output: { entryFileNames: ({ name }) => `${name.startsWith('student-') ? 'student' : 'assets'}/[name]-[hash].js` } },
  },
  // Không nhúng tệp nhỏ thành data: vì CSP chỉ cho phông từ 'self'.
  build: { target: 'es2022', assetsInlineLimit: 0 },
  // Hai gói này tự tìm tệp .wasm nằm cạnh mình, nên không được gộp trước.
  optimizeDeps: { exclude: ['@mujoco/mujoco', 'onnxruntime-web'] },
});
