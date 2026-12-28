/** Phần nội dung được phép đưa xuống trình duyệt. Danh sách cho phép, không phải danh sách cấm:
 *  thư mục mới thêm vào content/ mặc định không bị lộ. banks/ là đáp án ôn chương, chỉ ở máy chủ.
 *  Đáp án của bài kiểm định nằm chung tệp với đề bài, nên được lọc ra ở đây. */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/** Hình động minh họa bài học: GIF, WebP động, hoặc MP4, WebM nhẹ hơn nhiều. */
const DEMO = /^demos\/[^/]+\.(gif|webp|mp4|webm)$/;
const PUBLIC = [/^course\.\w+\.json$/, /^lessons\/[^/]+\.json$/, /^labs\/[^/]+\.json$/, DEMO];

/** Gói policy chỉ phát phần để xem: thông tin gói, bảng số liệu, hình robot và bản phát lại. Tệp mạng nơ-ron, nếu có trong gói, thì không. */
const PUBLIC_POLICY = /^[\w-]+\/((policy|verify|shapes)\.json|\w+\.f32)$/;

export interface PublicContent { version: string; files: Map<string, Buffer> }

/** Gói policy nằm cạnh thư mục nội dung và đi chung một phiên bản: thay gói là ra địa chỉ mới, không dùng nhầm bản cũ trong bộ nhớ đệm. */
export function readPublicContent(root: string, policies = join(root, '../policies')): PublicContent {
  const paths = readdirSync(root, { recursive: true, encoding: 'utf8' }).map((path) => path.replaceAll('\\', '/')).filter((path) => path.endsWith('.json') || DEMO.test(path)).sort();
  const hash = createHash('sha256');
  const files = new Map<string, Buffer>();
  for (const path of paths) {
    const data = readFileSync(join(root, path));
    // Phiên bản tính trên cả thư mục, nên sửa ngân hàng câu hỏi cũng ra phiên bản mới.
    hash.update(`${path}\0${data.length}\0`).update(data);
    if (PUBLIC.some((rule) => rule.test(path))) files.set(path, data);
  }
  const packs = !existsSync(policies) ? [] : readdirSync(policies, { recursive: true, encoding: 'utf8' }).map((path) => path.replaceAll('\\', '/')).filter((path) => PUBLIC_POLICY.test(path)).sort();
  for (const path of packs) {
    const data = readFileSync(join(policies, path));
    hash.update(`policies/${path}\0${data.length}\0`).update(data);
    files.set(`policies/${path}`, path.endsWith('/verify.json') ? withoutProgram(data) : data);
  }
  // Danh sách gói tự sinh, nên thêm một thư mục là gói đó hiện ra ở màn Kiểm định.
  files.set('policies/index.json', Buffer.from(JSON.stringify(packs.filter((path) => path.endsWith('/policy.json')).map((path) => JSON.parse(files.get(`policies/${path}`)!.toString('utf8')) as unknown))));
  const version = hash.digest('hex').slice(0, 12);
  for (const [path, data] of files) if (path.startsWith('course.')) files.set(path, withDemoAddress(data, version));
  for (const [path, data] of files) if (path.startsWith('labs/')) files.set(path, withoutAnswer(data));
  return { version, files };
}

/** Chương trình dùng để đo có dòng trùng với lời giải của bài điều khiển robot, nên chỉ phát số giây mỗi lần đi. null khi chương trình không ghi. */
function withoutProgram(data: Buffer): Buffer {
  const { program, ...report } = JSON.parse(data.toString('utf8')) as { program: string }, seconds = /\bwait\((\d+(?:\.\d+)?)\)/.exec(program)?.[1];
  return Buffer.from(JSON.stringify({ ...report, seconds: seconds === undefined ? null : Number(seconds) }));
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

const TYPES: Record<string, string> = { json: 'application/json; charset=utf-8', gif: 'image/gif', webp: 'image/webp', mp4: 'video/mp4', webm: 'video/webm', f32: 'application/octet-stream' };
export const contentTypeOf = (path: string): string => TYPES[path.split('.').at(-1)!]!;
