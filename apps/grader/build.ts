/** Đóng gói hai tệp mà Node không chạy thẳng được từ mã nguồn, vào apps/grader/dist:
 *  - host.mjs: chương trình duy nhất có trong container chạy code học sinh. Gộp thành một tệp để container không thấy gì khác của kho, nhất là lời giải.
 *  - blocks.mjs: Blockly. Bản dành cho Node của nó đòi cả một trình duyệt giả, nên lấy bản dành cho trình duyệt. */
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const at = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
for (const [name, entry, target] of [['host', './src/program-host.ts', 'node'], ['blocks', './src/blocks.ts', 'webworker']] as const) {
  await build({
    configFile: false, logLevel: 'error', ssr: { noExternal: true, target },
    build: { ssr: at(entry), outDir: at('./dist'), emptyOutDir: false, target: 'node22', rollupOptions: { output: { entryFileNames: `${name}.mjs`, inlineDynamicImports: true } } },
  });
}
