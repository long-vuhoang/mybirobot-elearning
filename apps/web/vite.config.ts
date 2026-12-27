import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { contentPlugin } from './content-plugin.ts';

/** CSP của trang chính, chép từ docs/02. Máy chủ thật phải gửi đúng chuỗi này. */
const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'";

export default defineConfig({
  plugins: [react(), contentPlugin(fileURLToPath(new URL('../../content', import.meta.url)))],
  worker: { format: 'es' },
  // Không nhúng tệp nhỏ thành data: vì CSP chỉ cho phông từ 'self'.
  build: { target: 'es2022', assetsInlineLimit: 0 },
  // Hai gói này tự tìm tệp .wasm nằm cạnh mình, nên không được gộp trước.
  optimizeDeps: { exclude: ['@mujoco/mujoco', 'onnxruntime-web'] },
  preview: { headers: { 'Content-Security-Policy': CSP } },
});
