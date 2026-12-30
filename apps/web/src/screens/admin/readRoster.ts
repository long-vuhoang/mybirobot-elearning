/** Mở tệp quản trị chọn. Tệp có thể hỏng, hoặc có người cố làm sập trang, nên dọn trước rồi mới đưa cho thư viện đọc Excel. */
import { rosterOf, type Reading, type Sheet } from './sheet.ts';
import { TEXT } from './text.ts';

const MB = 1024 * 1024, TOO_BIG = 5 * MB;
/** Tệp nén vài KB có thể bung ra hàng GB. Đo: danh sách 5000 dòng sáu cột là 2 MB, còn thư viện đọc 49 MB thì trang đứng 12 giây. */
const MOST_UNPACKED = 10 * MB;
/** Thư viện dựng bảng tới tận ô xa nhất. Một ô lạc ở XFD1048576 là 17 tỉ ô, hết sạch bộ nhớ. */
const LAST_ROW = 5000, NEAR_COLUMN = /^[A-Z]{1,2}$/;
/** Hình, biểu đồ, macro không liên quan tới danh sách thì không mở. */
const NEEDED = /^(\[Content_Types\]\.xml|(xl\/)?_rels\/[^/]+\.rels|xl\/(workbook|styles|sharedStrings)\.xml|xl\/worksheets\/[^/]+\.xml)$/i;

const isFar = (place: string): boolean => { const found = /^([A-Z]*)(\d+)$/.exec(place); return !found || Number(found[2]) > LAST_ROW || (found[1] !== '' && !NEAR_COLUMN.test(found[1]!)); };
/** Bỏ các dòng và ô ở quá xa. Thường chỉ là ô trống có định dạng, do tô màu cả cột. Đi qua từng thẻ đúng một lần, nên tệp cố tình không đóng thẻ cũng không làm treo trang.
 *  Trả null khi vẫn còn chỗ ở xa viết theo kiểu lạ. */
function trim(xml: string): string | null {
  const kept: string[] = [];
  let from = 0, /** Thẻ đang bỏ, chờ thẻ đóng của nó. */ skipping: string | null = null;
  for (const tag of xml.matchAll(/<(\/?)((?:\w+:)?(?:row|c))(?=[\s/>])([^>]*)>/g)) {
    const [whole, slash, name, rest] = tag as unknown as [string, string, string, string];
    if (skipping) { if (slash && name === skipping) { skipping = null; from = tag.index + whole.length; } continue; }
    const place = slash ? undefined : /\sr="([^"]*)"/.exec(rest)?.[1];
    if (place === undefined || !isFar(place)) continue;
    kept.push(xml.slice(from, tag.index));
    from = tag.index + whole.length;
    if (!rest.endsWith('/')) skipping = name;
  }
  if (skipping) return null;
  kept.push(xml.slice(from));
  const near = kept.join('');
  for (const [, , place] of near.matchAll(/\sr\s*=\s*(["'])([^"']*)\1/g)) if (isFar(place!)) return null;
  return near;
}

/** Bản sạch của tệp, chỉ gồm phần cần đọc. Ném lỗi khi tệp hỏng hoặc bung ra quá lớn. */
async function clean(bytes: Uint8Array): Promise<Blob> {
  const { strFromU8, strToU8, unzipSync, zipSync } = await import('fflate');
  let total = 0;
  const files = unzipSync(bytes, { filter: ({ name, originalSize }) => { if (!NEEDED.test(name)) return false; total += originalSize; if (total > MOST_UNPACKED) throw new Error('bung ra quá lớn'); return true; } });
  for (const [name, content] of Object.entries(files)) {
    if (!/worksheets\//i.test(name)) continue;
    const xml = trim(strFromU8(content));
    if (xml === null) throw new Error('ô ở quá xa');
    files[name] = strToU8(xml);
  }
  return new Blob([zipSync(files, { level: 0 }) as Uint8Array<ArrayBuffer>]);
}

export async function readRoster(file: File): Promise<Reading> {
  if (/\.xls$/i.test(file.name)) return { trouble: TEXT.trouble.oldExcel };
  if (/\.(csv|txt|tsv)$/i.test(file.name)) return { trouble: TEXT.trouble.csv };
  if (file.size > TOO_BIG) return { trouble: TEXT.trouble.tooBig };
  // Chỉ tải khi có tệp. Bản này không mở Worker, vì CSP của trang chặn Worker tạo từ mã.
  const reader = await import('read-excel-file/universal-single-thread').catch(() => null);
  if (!reader) return { trouble: TEXT.trouble.noReader };
  try { return rosterOf(await reader.default(await clean(new Uint8Array(await file.arrayBuffer()))) as Sheet[]); } catch { return { trouble: TEXT.trouble.notExcel }; }
}
