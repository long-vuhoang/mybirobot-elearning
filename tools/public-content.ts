/** Phần nội dung được phép đưa xuống trình duyệt. Danh sách cho phép, không phải danh sách cấm:
 *  thư mục mới thêm vào content/ mặc định không bị lộ. banks/ là đáp án ôn chương, chỉ ở máy chủ. */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const PUBLIC = [/^course\.\w+\.json$/, /^lessons\/[^/]+\.json$/, /^labs\/[^/]+\.json$/];

export interface PublicContent { version: string; files: Map<string, Buffer> }

export function readPublicContent(root: string): PublicContent {
  const paths = readdirSync(root, { recursive: true, encoding: 'utf8' }).map((path) => path.replaceAll('\\', '/')).filter((path) => path.endsWith('.json')).sort();
  const hash = createHash('sha256');
  const files = new Map<string, Buffer>();
  for (const path of paths) {
    const data = readFileSync(join(root, path));
    // Phiên bản tính trên cả thư mục, nên sửa ngân hàng câu hỏi cũng ra phiên bản mới.
    hash.update(`${path}\0${data.length}\0`).update(data);
    if (PUBLIC.some((rule) => rule.test(path))) files.set(path, data);
  }
  return { version: hash.digest('hex').slice(0, 12), files };
}
