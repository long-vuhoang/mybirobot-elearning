/** Tạo tệp .xlsx nhỏ nhất Excel mở được, không cần thư viện. Dùng để viết tệp mẫu và để thử màn nhập danh sách. */
import { crc32, deflateRawSync, inflateRawSync } from 'node:zlib';

/** Chữ, số, hoặc ngày, đúng ba kiểu ô hay gặp trong danh sách lớp. */
export type XlsxCell = string | number | Date | null;
const safe = (text: string): string => text.replace(/[&<>"]/g, (one) => `&#${one.charCodeAt(0)};`);
const column = (index: number): string => String.fromCharCode(65 + index);

/** Tệp zip: mỗi tệp một phần đầu, rồi mục lục ở cuối. packed: nén lại. claim: ghi gian cỡ thật, để thử tệp tấn công. */
export function zip(files: Record<string, string | Buffer>, { packed = false, claim }: { packed?: boolean; claim?: number } = {}): Buffer {
  const bodies: Buffer[] = [], index: Buffer[] = [];
  let at = 0;
  for (const [name, text] of Object.entries(files)) {
    const path = Buffer.from(name), whole = Buffer.from(text as string), data = packed ? deflateRawSync(whole) : whole, head = Buffer.alloc(30), entry = Buffer.alloc(46);
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(0x0800, 6); head.writeUInt16LE(packed ? 8 : 0, 8); head.writeUInt16LE(0x21, 12); head.writeUInt32LE(crc32(whole), 14); head.writeUInt32LE(data.length, 18); head.writeUInt32LE(claim ?? whole.length, 22); head.writeUInt16LE(path.length, 26);
    entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE(20, 4); head.copy(entry, 6, 4, 30); entry.writeUInt32LE(at, 42);
    bodies.push(head, path, data); index.push(entry, path);
    at += head.length + path.length + data.length;
  }
  const list = Buffer.concat(index), end = Buffer.alloc(22), count = Object.keys(files).length;
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(count, 8); end.writeUInt16LE(count, 10); end.writeUInt32LE(list.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...bodies, list, end]);
}
const cellOf = (value: XlsxCell, at: string): string => {
  if (value === null || value === '') return '';
  if (typeof value === 'number') return `<c r="${at}"><v>${value}</v></c>`;
  if (value instanceof Date) return `<c r="${at}" s="1"><v>${value.getTime() / 86_400_000 + 25_569}</v></c>`;
  return `<c r="${at}" t="inlineStr"><is><t xml:space="preserve">${safe(value)}</t></is></c>`;
};

/** Mỗi trang tính là một bảng, dòng đầu của bảng là dòng 1 trong Excel. widths là bề rộng từng cột, tính bằng số chữ. Cột có bề rộng thì để kiểu chữ, nhờ vậy gõ lớp 8/1 không bị Excel đổi thành ngày. */
export function partsOf(sheets: Record<string, XlsxCell[][]>, widths: number[] = []): Record<string, string> {
  const names = Object.keys(sheets), head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', links = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', pack = 'http://schemas.openxmlformats.org/package/2006', type = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  return {
    '[Content_Types].xml': `${head}<Types xmlns="${pack}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/>${names.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${type}.worksheet+xml"/>`).join('')}</Types>`,
    '_rels/.rels': `${head}<Relationships xmlns="${pack}/relationships"><Relationship Id="rId1" Type="${links}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${head}<workbook xmlns="${main}" xmlns:r="${links}"><sheets>${names.map((name, i) => `<sheet name="${safe(name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${head}<Relationships xmlns="${pack}/relationships">${names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${links}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${names.length + 1}" Type="${links}/styles" Target="styles.xml"/></Relationships>`,
    // Kiểu 0 là thường, kiểu 1 là ngày (số 14 là dạng ngày có sẵn của Excel), kiểu 2 là chữ (số 49).
    'xl/styles.xml': `${head}<styleSheet xmlns="${main}"><fonts count="1"><font><sz val="12"/><name val="Arial"/></font></fonts><fills count="1"><fill><patternFill patternType="none"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf numFmtId="14" applyNumberFormat="1"/><xf numFmtId="49" applyNumberFormat="1"/></cellXfs></styleSheet>`,
    ...Object.fromEntries(names.map((name, i) => [`xl/worksheets/sheet${i + 1}.xml`, `${head}<worksheet xmlns="${main}">${widths.length ? `<cols>${widths.map((width, c) => `<col min="${c + 1}" max="${c + 1}" width="${width}" customWidth="1" style="2"/>`).join('')}</cols>` : ''}<sheetData>${sheets[name]!.map((row, r) => `<row r="${r + 1}">${row.map((value, c) => cellOf(value, `${column(c)}${r + 1}`)).join('')}</row>`).join('')}</sheetData></worksheet>`])),
  };
}
export const xlsxOf = (...of: Parameters<typeof partsOf>): Buffer => zip(partsOf(...of));

/** Đọc ngược một tệp zip ra chữ của từng tệp con, để xem web ghi gì vào tệp tải về. */
export function unzip(file: Buffer): Record<string, string> {
  const found: Record<string, string> = {}, end = file.lastIndexOf(Buffer.from('PK\x05\x06'));
  for (let at = file.readUInt32LE(end + 16), left = file.readUInt16LE(end + 10); left > 0; left--) {
    const name = file.readUInt16LE(at + 28), start = file.readUInt32LE(at + 42), body = start + 30 + file.readUInt16LE(start + 26) + file.readUInt16LE(start + 28), data = file.subarray(body, body + file.readUInt32LE(at + 20));
    found[file.toString('utf8', at + 46, at + 46 + name)] = (file.readUInt16LE(at + 10) ? inflateRawSync(data) : data).toString('utf8');
    at += 46 + name + file.readUInt16LE(at + 30) + file.readUInt16LE(at + 32);
  }
  return found;
}
