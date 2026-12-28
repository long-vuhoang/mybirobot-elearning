/** In toàn bộ nội dung ra một tệp dễ đọc để duyệt câu chữ. Có đáp án, nên không đưa cho học sinh.
 *  Chạy: npm run content:print. Kết quả: test-results/noi-dung.md */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const read = (path) => JSON.parse(readFileSync(`content/${path}`, 'utf8')), out = [];
const step = (s, n) => {
  out.push(`${n}. ${s.bonus ? '(Câu hỏi thêm) ' : ''}**${s.title}** ${s.widget.type === 'none' ? '' : `*(hình: ${s.widget.type})*`}`);
  if (s.options) out.push(...s.options.map((o, i) => `   - ${i === s.answer.choice ? '✅' : '▫️'} ${o}`)); else out.push(`   - ✅ kéo tới ${s.answer.min === s.answer.max ? s.answer.min : `${s.answer.min} đến ${s.answer.max}`}`);
  out.push(`   - Đúng: ${s.feedback.correct}`); if (s.feedback.wrong !== s.feedback.correct) out.push(`   - Chưa đúng: ${s.feedback.wrong}${s.feedback.tooHigh && s.feedback.tooHigh !== s.feedback.wrong ? ` / ${s.feedback.tooHigh}` : ''}`);
};
for (const level of ['lop5', 'thcs', 'thpt']) {
  const course = read(`course.${level}.json`);
  out.push(`# ${course.title} (${level})`);
  course.chapters.forEach((chapter, i) => {
    out.push(`## Chương ${i + 1}: ${chapter.title}`);
    for (const ref of chapter.lessons) {
      const path = `${{ theory: 'lessons', review: 'banks' }[ref.kind] ?? 'labs'}/${ref.id}.json`;
      out.push(`### ${ref.title} \`${ref.id}\``, ref.ask ? `*${ref.ask}*` : '');
      if (!existsSync(`content/${path}`)) { out.push('Chưa có nội dung.'); continue; }
      const lesson = read(path);
      if (lesson.sources.length) out.push(`Nguồn: ${lesson.sources.map((s) => `[${s.title}](${s.url})`).join(', ')}`, '');
      if (lesson.passPercent) out.push(`Ngưỡng qua bài: ${lesson.passPercent}%`, '');
      if (lesson.task) out.push(`Việc cần làm: ${lesson.task}`, `Ba sao: \`${JSON.stringify(lesson.stars)}\``);
      (lesson.steps ?? lesson.bank ?? []).forEach((s, n) => step(s, n + 1));
    }
  });
}
mkdirSync('test-results', { recursive: true });
writeFileSync('test-results/noi-dung.md', `${out.join('\n')}\n`);
console.log(`Đã ghi test-results/noi-dung.md, ${out.length} dòng.`);
