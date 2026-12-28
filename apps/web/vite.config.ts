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

/** Bản may-chu và bản phát hành gọi API cùng địa chỉ với trang, như khi triển khai thật. */
const proxy = { '/api': process.env.API_URL ?? 'http://127.0.0.1:3001' };

export default defineConfig({
  plugins: [react(), csp, contentPlugin(fileURLToPath(new URL('../../content', import.meta.url)))],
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
});
