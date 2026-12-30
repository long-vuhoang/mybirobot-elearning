/** Ghi tệp Excel ngay trong trình duyệt. Mọi chữ ghi dạng chữ thường, nên tên lớp bắt đầu bằng dấu "=" cũng không thành công thức. */
import { strToU8, zipSync } from 'fflate';
import type { OutSheet } from './report.ts';

const TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml', OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
/** Bỏ ký tự điều khiển, vì có một ký tự như vậy là Excel báo tệp hỏng. */
// biome-ignore lint/suspicious/noControlCharactersInRegex: đang tìm đúng các ký tự đó
const xmlOf = (text: string): string => text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const place = (column: number, row: number): string => `${String.fromCharCode(65 + column)}${row + 1}`;
const WIDEST = 60;

function sheetXml({ rows }: OutSheet): string {
  const widths = Array.from({ length: Math.max(...rows.map((row) => row.length)) }, (_, i) => Math.min(WIDEST, 3 + Math.max(...rows.map((row) => String(row[i] ?? '').length))));
  const lines = rows.map((row, y) => `<row r="${y + 1}">${row.map((cell, x) => (cell === null ? '' : typeof cell === 'number' ? `<c r="${place(x, y)}"><v>${cell}</v></c>` : `<c r="${place(x, y)}" t="inlineStr"${y === 0 ? ' s="1"' : ''}><is><t xml:space="preserve">${xmlOf(cell)}</t></is></c>`)).join('')}</row>`);
  return `${HEAD}<worksheet xmlns="${MAIN}"><cols>${widths.map((width, i) => `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`).join('')}</cols><sheetData>${lines.join('')}</sheetData></worksheet>`;
}
export function xlsxOf(sheets: readonly OutSheet[]): Uint8Array<ArrayBuffer> {
  const files: Record<string, string> = {
    '[Content_Types].xml': `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${TYPE}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${TYPE}.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${TYPE}.worksheet+xml"/>`).join('')}</Types>`,
    '_rels/.rels': `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${OFFICE}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${OFFICE}"><sheets>${sheets.map(({ name }, i) => `<sheet name="${xmlOf(name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${OFFICE}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${OFFICE}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `${HEAD}<styleSheet xmlns="${MAIN}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/></cellXfs></styleSheet>`,
    ...Object.fromEntries(sheets.map((sheet, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(sheet)])),
  };
  return zipSync(Object.fromEntries(Object.entries(files).map(([name, text]) => [name, strToU8(text)]))) as Uint8Array<ArrayBuffer>;
}
export function download(name: string, sheets: readonly OutSheet[]): void {
  const url = URL.createObjectURL(new Blob([xlsxOf(sheets)], { type: `${TYPE}.sheet` })), link = document.createElement('a');
  link.href = url; link.download = `${name}.xlsx`;
  link.click();
  // Safari cần địa chỉ này còn sống thêm một lúc sau khi bấm.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
