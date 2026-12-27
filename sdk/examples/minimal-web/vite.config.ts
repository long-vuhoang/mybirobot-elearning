import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const workspaceRoot = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig({
  base: './',
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
  // Hai gói này tự tìm file .wasm nằm cạnh mình, nên không được gộp trước.
  optimizeDeps: { exclude: ['@mujoco/mujoco', 'onnxruntime-web'] },
  server: { fs: { allow: [workspaceRoot] } },
});
