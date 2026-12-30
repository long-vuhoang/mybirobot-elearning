/** Quản trị chỉ với tới được lớp và học sinh của trường mình. Lệnh nào nhận mã từ trình duyệt cũng phải lấy qua đây. */
import type { Context } from 'hono';
import { levelOfGrade } from 'scoring';
import type { Content, Track } from './content.ts';
import type { Sql, Tx } from './db.ts';
import { Failure } from './failure.ts';
import type { User } from './sessions.ts';

const SAY = { noClass: 'Không tìm thấy lớp này.', noStudent: 'Không tìm thấy học sinh này.', noGroup: 'Không có lớp nào ở khối này.' };
/** c.get('admin') là quản trị đang gọi. Trường lấy từ đây, không bao giờ lấy từ dữ liệu trình duyệt gửi. */
export interface AdminEnv { Variables: { admin: User } }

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

/** Nhóm quản trị đang xem: ?class= là một lớp, hoặc ?year= và ?grade= là cả khối. Một khối học chung một lộ trình nên gộp được. */
export async function groupOf(c: Context<AdminEnv>, sql: Sql, content: Content): Promise<{ rooms: ClassRow[]; track: Track }> {
  const admin = c.get('admin'), id = c.req.query('class');
  if (id !== undefined) { const room = await classIn(sql, admin, id); return { rooms: [room], track: content.track(levelOfGrade(room.grade)) }; }
  const grade = Number(c.req.query('grade')), year = c.req.query('year') ?? '';
  const rooms = Number.isInteger(grade) ? await sql<ClassRow[]>`select id, name, grade, school_year as "schoolYear" from classes where school_id = ${admin.schoolId} and school_year = ${year} and grade = ${grade}` : [];
  if (!rooms.length) throw new Failure('NOT_FOUND', SAY.noGroup);
  return { rooms: [...rooms].sort((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true })), track: content.track(levelOfGrade(grade)) };
}
