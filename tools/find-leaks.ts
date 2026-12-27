/** Tìm đáp án lọt vào bản build công khai: ngân hàng ôn chương và lời giải của SDK. */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { LESSONS } from 'lessons';
import { SOLUTIONS } from 'lessons/solutions';

/** Dòng chỉ có trong lời giải, không có trong đề hay code cho sẵn của bất kỳ bài nào. */
const inCatalog = JSON.stringify(LESSONS);
export const solutionLines = [...new Set(Object.values(SOLUTIONS).flatMap((code) => code.split('\n')).map((line) => line.trim()))]
  .filter((line) => line.length >= 20 && !inCatalog.includes(JSON.stringify(line).slice(1, -1)));

function bankTitles(content: string): string[] {
  const banks = join(content, 'banks');
  if (!existsSync(banks)) return [];
  return readdirSync(banks).filter((file) => file.endsWith('.json'))
    .flatMap((file) => (JSON.parse(readFileSync(join(banks, file), 'utf8')) as { bank: { title: string }[] }).bank.map((step) => step.title));
}

export function findLeaks(dist: string, content: string): string[] {
  const secrets = [...solutionLines, ...bankTitles(content)].flatMap((text) => [text, JSON.stringify(text).slice(1, -1)]);
  const leaks: string[] = [];
  for (const path of readdirSync(dist, { recursive: true, encoding: 'utf8' })) {
    if (/(^|[\\/])(banks|solutions)\b/.test(path)) leaks.push(`${path}: tên tệp`);
    const file = join(dist, path);
    if (!statSync(file).isFile() || !/\.(js|mjs|json|html|css|map|txt)$/.test(path)) continue;
    const text = readFileSync(file, 'utf8');
    if (/["']?\bbank["']?\s*:\s*\[/.test(text)) leaks.push(`${path}: có mảng bank`);
    const secret = secrets.find((s) => text.includes(s));
    if (secret) leaks.push(`${path}: có "${secret}"`);
  }
  return leaks;
}
