/** Sinh docs/lesson-map.md từ dữ liệu bài học, khối lệnh và COMMANDS. Chạy: npm run docs */
import { writeFileSync } from 'node:fs';
import { BLOCKS } from '../packages/blockly-bridge/src/blocks.ts';
import { LESSONS } from '../packages/lessons/src/index.ts';
import { SOLUTIONS } from '../packages/lessons/src/solutions.ts';
import { COMMANDS } from '../packages/mybirobot-sdk/src/index.ts';

const FILES = { 'Cấp 1': 'cap1.ts', 'Cấp 2': 'cap2.ts', 'Cấp 3': 'cap3.ts' };
const commandsIn = (code) => [...new Set([...code.matchAll(/robot\.(\w+)\(/g)].map((m) => m[1]))];
const list = (items) => items.map((i) => `\`${i}\``).join(', ') || '–';
const row = (...cells) => `| ${cells.join(' | ')} |`;
const usedBy = (test) => LESSONS.filter((l) => l.play && test(l)).map((l) => l.id).join(', ') || '–';
const sceneOf = ({ scene }) => [scene.robot === 'arms' ? 'robot tay' : 'robot chân', scene.goal && 'cờ', scene.suspended && 'treo dây', scene.faults && 'lỗi cài sẵn', ...(scene.objects ?? []).map((o) => o.name)].filter(Boolean).join(', ');

export function renderLessonMap() {
  const lines = [
    '# Bản đồ bài học', '',
    '> File này được sinh tự động bằng `npm run docs`. Đừng sửa tay. Muốn đổi bài, xem [doi-bai-hoc.md](doi-bai-hoc.md).', '',
    '## Bài → khối → lệnh', '',
    row('Bài', 'Tên', 'Trạng thái', 'Cảnh', 'Khối đưa cho học sinh', 'Lệnh SDK trong lời giải', 'File'), row(...Array(7).fill('---')),
    ...LESSONS.map((l) => row(l.id, l.title, l.status === 'ready' ? 'Chạy được' : 'Mới có nội dung', l.play ? sceneOf(l.play) : '–',
      l.play?.mode === 'code' ? 'code tay' : list(l.play?.blocks ?? []), l.play ? list(commandsIn(SOLUTIONS[l.id])) : '–', `\`catalog/${FILES[l.level]}\``)),
    '', '## Lệnh SDK → bài dùng tới', '',
    row('Lệnh', 'Việc', 'Robot', 'Làm thời gian trôi', 'Khối gọi lệnh này', 'Bài'), row(...Array(6).fill('---')),
    ...Object.entries(COMMANDS).map(([name, spec]) => row(`\`${name}\``, spec.summary, spec.robots.map((r) => (r === 'arms' ? 'tay' : 'chân')).join(', '), spec.takesTime ? 'có' : 'không',
      list(Object.entries(BLOCKS).filter(([, b]) => b.command === name).map(([b]) => b)), usedBy((l) => commandsIn(SOLUTIONS[l.id]).includes(name)))),
    '', '## Khối → bài dùng tới', '',
    row('Khối', 'Chữ trên khối', 'Bài'), row('---', '---', '---'),
    ...Object.entries(BLOCKS).map(([name, spec]) => row(`\`${name}\``, spec.message.replace(/%\d/g, '▢'), usedBy((l) => l.play.blocks?.includes(name)))),
  ];
  return `${lines.join('\n')}\n`;
}

if (process.argv[1] === import.meta.filename) {
  writeFileSync(new URL('../docs/lesson-map.md', import.meta.url), renderLessonMap());
  console.log('Đã ghi docs/lesson-map.md');
}
