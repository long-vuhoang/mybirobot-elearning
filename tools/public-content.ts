/** Phần nội dung được phép đưa xuống trình duyệt. Danh sách cho phép, không phải danh sách cấm:
 *  thư mục mới thêm vào content/ mặc định không bị lộ. banks/ là đáp án ôn chương, chỉ ở máy chủ.
 *  Đáp án của bài kiểm định nằm chung tệp với đề bài, nên được lọc ra ở đây. */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/** Hình động minh họa bài học: GIF, WebP động, hoặc MP4, WebM nhẹ hơn nhiều. */
const DEMO = /^demos\/[^/]+\.(gif|webp|mp4|webm)$/;
const PUBLIC = [/^course\.\w+\.json$/, /^lessons\/[^/]+\.json$/, /^labs\/[^/]+\.json$/, DEMO];

export interface PublicContent { version: string; files: Map<string, Buffer> }

export function readPublicContent(root: string): PublicContent {
  const paths = readdirSync(root, { recursive: true, encoding: 'utf8' }).map((path) => path.replaceAll('\\', '/')).filter((path) => path.endsWith('.json') || DEMO.test(path)).sort();
  const hash = createHash('sha256');
  const files = new Map<string, Buffer>();
  for (const path of paths) {
    const data = readFileSync(join(root, path));
    // Phiên bản tính trên cả thư mục, nên sửa ngân hàng câu hỏi cũng ra phiên bản mới.
    hash.update(`${path}\0${data.length}\0`).update(data);
    if (PUBLIC.some((rule) => rule.test(path))) files.set(path, data);
  }
  const version = hash.digest('hex').slice(0, 12);
  for (const [path, data] of files) if (path.startsWith('course.')) files.set(path, withDemoAddress(data, version));
  for (const [path, data] of files) if (path.startsWith('labs/')) files.set(path, withoutAnswer(data));
  return { version, files };
}

/** Bài kiểm định chỉ giữ câu hỏi và các lựa chọn. Bài thực hành khác giữ nguyên từng byte. */
function withoutAnswer(data: Buffer): Buffer {
  const lesson = JSON.parse(data.toString('utf8')) as { kind: string; weakest?: { question: string; options: string[] } };
  if (lesson.kind !== 'verify') return data;
  const { question, options } = lesson.weakest!;
  return Buffer.from(JSON.stringify({ ...lesson, weakest: { question, options } }));
}

/** Người soạn chỉ ghi tên tệp. Trình duyệt nhận địa chỉ có phiên bản, để đổi hình là thấy ngay chứ không dùng bản cũ trong bộ nhớ đệm. */
function withDemoAddress(data: Buffer, version: string): Buffer {
  const course = JSON.parse(data.toString('utf8')) as { chapters: { lessons: { demo?: string }[] }[] };
  for (const { lessons } of course.chapters) for (const lesson of lessons) if (lesson.demo) lesson.demo = `/content/${version}/demos/${lesson.demo}`;
  return Buffer.from(JSON.stringify(course));
}

const TYPES: Record<string, string> = { json: 'application/json; charset=utf-8', gif: 'image/gif', webp: 'image/webp', mp4: 'video/mp4', webm: 'video/webm' };
export const contentTypeOf = (path: string): string => TYPES[path.split('.').at(-1)!]!;
