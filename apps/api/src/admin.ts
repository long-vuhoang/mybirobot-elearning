/** Phần quản trị trường, luật và bảng quyền ở docs/13. Mọi đường dẫn bắt đầu bằng /school đều qua chốt chặn dưới đây, nên lệnh thêm sau không thể quên kiểm quyền. */
import { ROSTER_LIMITS, rosterImportSchema } from 'contracts';
import { Hono, type MiddlewareHandler } from 'hono';
import { readBody, sessionOf } from './account.ts';
import type { Sql, Tx } from './db.ts';
import { importRoster } from './enroll.ts';
import { Failure } from './failure.ts';
import type { User } from './sessions.ts';

const SAY = {
  adminsOnly: 'Phần này chỉ dành cho quản trị của trường.',
  firstPassword: 'Cần đặt mật khẩu mới trước khi quản lý trường.',
  badRoster: `Danh sách không đúng khuôn, hoặc dài quá ${ROSTER_LIMITS.rows} học sinh.`,
  noClass: 'Không tìm thấy lớp này.',
  noStudent: 'Không tìm thấy học sinh này.',
};
/** c.get('admin') là quản trị đang gọi. Trường lấy từ đây, không bao giờ lấy từ dữ liệu trình duyệt gửi. */
export interface AdminEnv { Variables: { admin: User } }

const adminsOnly = (sql: Sql): MiddlewareHandler<AdminEnv> => async (c, next) => {
  const { user } = await sessionOf(c, sql);
  if (user.role !== 'school_admin') throw new Failure('FORBIDDEN', SAY.adminsOnly);
  // Mật khẩu ban đầu có người khác đã thấy, mà tài khoản này đọc được tên của cả trường.
  if (user.mustChangePassword) throw new Failure('FORBIDDEN', SAY.firstPassword);
  c.set('admin', user);
  await next();
};

/** Mã sai dạng thì PostgreSQL báo lỗi chứ không trả về trống. */
const isId = (id: string): boolean => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);

export interface ClassRow { id: string; name: string; grade: number; schoolYear: string }
/** Lớp của trường khác thì báo như không tồn tại, để không dò được trường khác có gì. */
export async function classIn(sql: Sql | Tx, { schoolId }: User, id: string): Promise<ClassRow> {
  const [row] = isId(id) ? await sql<ClassRow[]>`select id, name, grade, school_year as "schoolYear" from classes where id = ${id} and school_id = ${schoolId}` : [];
  if (!row) throw new Failure('NOT_FOUND', SAY.noClass);
  return row;
}
export interface StudentRow { id: string; displayName: string; username: string; classId: string; locked: boolean }
/** Chỉ tìm trong học sinh: quản trị không sửa được tài khoản giáo viên hay quản trị qua đường này. */
export async function studentIn(sql: Sql | Tx, { schoolId }: User, id: string): Promise<StudentRow> {
  const [row] = isId(id) ? await sql<StudentRow[]>`select id, display_name as "displayName", username, class_id as "classId", disabled_at is not null as locked from users where id = ${id} and school_id = ${schoolId} and role = 'student'` : [];
  if (!row) throw new Failure('NOT_FOUND', SAY.noStudent);
  return row;
}

export function adminRoutes(sql: Sql): Hono<AdminEnv> {
  const routes = new Hono<AdminEnv>();
  routes.use('/school/*', adminsOnly(sql));

  // Không dùng Idempotency-Key: nhớ câu trả lời để gửi lại là lưu mật khẩu chưa băm. Gửi trùng thì lần sau thấy các em đã có, không tạo thêm.
  routes.post('/school/roster', async (c) => {
    const { success, data } = rosterImportSchema.safeParse(await readBody(c));
    if (!success) throw new Failure('INVALID', SAY.badRoster);
    return c.json(await importRoster(sql, c.get('admin'), data));
  });

  return routes;
}
