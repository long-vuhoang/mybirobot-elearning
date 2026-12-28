/** Phát nội dung công khai ở /content/<phiên bản>/..., cả lúc phát triển lẫn trong bản build. */
import type { Plugin } from 'vite';
import { contentTypeOf, readPublicContent } from '../../tools/public-content.ts';

export function contentPlugin(root: string): Plugin {
  return {
    name: 'mybirobot-content',
    config: () => ({ define: { __CONTENT_VERSION__: JSON.stringify(readPublicContent(root).version) } }),
    configureServer(server) {
      server.middlewares.use('/content', (request, response, next) => {
        // Lúc phát triển bỏ qua phiên bản để sửa JSON xong tải lại là thấy.
        const path = decodeURIComponent((request.url ?? '').split('?')[0]!).replace(/^\/[^/]+\//, '');
        const data = readPublicContent(root).files.get(path);
        if (!data) return next();
        response.setHeader('Content-Type', contentTypeOf(path));
        response.end(data);
      });
    },
    generateBundle() {
      const { version, files } = readPublicContent(root);
      for (const [path, source] of files) this.emitFile({ type: 'asset', fileName: `content/${version}/${path}`, source });
    },
  };
}
