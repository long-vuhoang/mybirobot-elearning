/** Phiếu ý kiến cuối chương, luật ở docs/16. Đã hứa với các em là ẩn danh: không ghi log, không lưu, không trả về bất cứ thứ gì cho biết em nào trả lời gì. */
import { opinionReplySchema, surveySwitchSchema } from 'contracts';
import { Hono } from 'hono';
import { readBody } from './account.ts';
import type { Content } from './content.ts';
import type { Sql } from './db.ts';
import { Failure } from './failure.ts';
import { studentOf } from './learning.ts';
import { type AdminEnv, classIn } from './reach.ts';
import { note } from './students.ts';

const SAY = {
  shape: 'Dữ liệu gửi lên không đúng khuôn.',
  noChapter: 'Không tìm thấy chương này.',
  notDone: 'Cần học xong chương này đã.',
  closed: 'Lớp hiện không mở phiếu ý kiến.',
};
export const SAY_CONFIRM = 'Cần có thầy cô ở đó khi các em trả lời, và đã thông báo cho phụ huynh.';

export function surveyRoutes(sql: Sql, content: Content): Hono {
  const routes = new Hono();

  routes.post('/me/chapters/:id/opinion', async (c) => {
    const { user, track } = await studentOf(c, sql, content), { success, data } = opinionReplySchema.safeParse(await readBody(c)), chapter = track.course.chapters.find(({ id }) => id === c.req.param('id'));
    if (!success) throw new Failure('INVALID', SAY.shape);
    if (!chapter) throw new Failure('NOT_FOUND', SAY.noChapter);
    const reviews = chapter.lessons.filter(({ kind }) => kind === 'review').map(({ id }) => id), { opinion } = data;
    await sql.begin(async (tx) => {
      const [done] = reviews.length ? await tx`select 1 from lesson_progress where user_id = ${user.id} and lesson_id in ${tx(reviews)} and completed_at is not null` : [];
      if (!done) throw new Failure('LOCKED', SAY.notDone);
      // Giữ dòng của lớp để thầy cô tắt phiếu cùng lúc thì hoặc trước hẳn, hoặc sau hẳn.
      const [room] = await tx<{ id: string; open: boolean }[]>`select id, survey_open as open from classes where id = ${user.classId} for share`;
      if (!room?.open) throw new Failure('FORBIDDEN', SAY.closed);
      // Gửi lại sau khi mất mạng, hay mở hai tab, vẫn chỉ tính một phiếu.
      const { count: fresh } = await tx`insert into survey_done (user_id, chapter_id) values (${user.id}, ${chapter.id}) on conflict do nothing`;
      if (!fresh || !opinion) return;
      await tx`insert into opinions (class_id, chapter_id, fit, liking, more, helps) values (${room.id}, ${chapter.id}, ${opinion.fit}, ${opinion.liking}, ${opinion.more}, ${opinion.helps})
        on conflict (class_id, chapter_id, fit, liking, more, helps) do update set votes = opinions.votes + 1`;
    });
    return c.body(null, 204);
  });

  return routes;
}

export function addSurveyRoutes(routes: Hono<AdminEnv>, sql: Sql): void {
  /** Mở hay tắt phiếu cho một lớp. */
  routes.post('/school/classes/:id/survey', async (c) => {
    const admin = c.get('admin'), body = await readBody(c), { success, data } = surveySwitchSchema.safeParse(body);
    if (!success) throw new Failure('INVALID', body.open === true ? SAY_CONFIRM : SAY.shape);
    await sql.begin(async (tx) => {
      const { id } = await classIn(tx, admin, c.req.param('id')), { count: changed } = await tx`update classes set survey_open = ${data.open} where id = ${id} and survey_open <> ${data.open}`;
      if (changed) await note(tx, admin, data.open ? 'survey_open' : 'survey_close', id);
    });
    return c.body(null, 204);
  });
}
