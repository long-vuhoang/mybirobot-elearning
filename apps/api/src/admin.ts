/** Phần quản trị trường, luật và bảng quyền ở docs/13. Mọi đường dẫn bắt đầu bằng /school đều qua chốt chặn dưới đây, nên lệnh thêm sau không thể quên kiểm quyền. */
import { ROSTER_LIMITS, rosterImportSchema } from 'contracts';
import { Hono, type MiddlewareHandler } from 'hono';
import { readBody, sessionOf } from './account.ts';
import type { Content } from './content.ts';
import type { Sql } from './db.ts';
import { addEffectRoutes } from './effect.ts';
import { importRoster } from './enroll.ts';
import { Failure } from './failure.ts';
import { addPollRoutes } from './polls.ts';
import type { AdminEnv } from './reach.ts';
import { addStudentRoutes } from './students.ts';
import { addSurveyRoutes } from './surveys.ts';

const SAY = {
  adminsOnly: 'Phần này chỉ dành cho quản trị của trường.',
  firstPassword: 'Cần đặt mật khẩu mới trước khi quản lý trường.',
  badRoster: `Danh sách không đúng khuôn, hoặc dài quá ${ROSTER_LIMITS.rows} học sinh.`,
};
const adminsOnly = (sql: Sql): MiddlewareHandler<AdminEnv> => async (c, next) => {
  const { user } = await sessionOf(c, sql);
  if (user.role !== 'school_admin') throw new Failure('FORBIDDEN', SAY.adminsOnly);
  // Mật khẩu ban đầu có người khác đã thấy, mà tài khoản này đọc được tên của cả trường.
  if (user.mustChangePassword) throw new Failure('FORBIDDEN', SAY.firstPassword);
  c.set('admin', user);
  await next();
};

export function adminRoutes(sql: Sql, content: Content): Hono<AdminEnv> {
  const routes = new Hono<AdminEnv>();
  routes.use('/school/*', adminsOnly(sql));

  // Không dùng Idempotency-Key: nhớ câu trả lời để gửi lại là lưu mật khẩu chưa băm. Gửi trùng thì lần sau thấy các em đã có, không tạo thêm.
  routes.post('/school/roster', async (c) => {
    const { success, data } = rosterImportSchema.safeParse(await readBody(c));
    if (!success) throw new Failure('INVALID', SAY.badRoster);
    return c.json(await importRoster(sql, c.get('admin'), data));
  });
  addStudentRoutes(routes, sql);
  addSurveyRoutes(routes, sql, content);
  addEffectRoutes(routes, sql, content);
  addPollRoutes(routes, sql);

  return routes;
}
