/** Quản lý lớp và học sinh, luật 12 tới 16 ở docs/13. Mọi việc ghi đều thêm một dòng nhật ký trong cùng giao dịch. */
import { randomInt } from 'node:crypto';
import { type AccountSlip, type AuditAction, type AuditEntry, newStudentSchema, type SchoolClass, type SchoolOverview, type SchoolStudent, schoolYearSchema, studentChangeSchema } from 'contracts';
import { nameFault, plain, properName, tidy, usernameOf } from 'contracts/roster';
import type { Hono } from 'hono';
import { readBody } from './account.ts';
import type { Sql, Tx } from './db.ts';
import { newSecrets } from './enroll.ts';
import { Failure } from './failure.ts';
import { type AdminEnv, classIn, studentIn } from './reach.ts';
import { lockSchool } from './schools.ts';
import type { User } from './sessions.ts';

const SAY = { shape: 'Dữ liệu gửi lên không đúng khuôn.', find: 'Gõ ít nhất 2 chữ để tìm.', year: 'Năm học không đúng.', nobody: 'Lớp này không còn em nào chưa đăng nhập.', wrongName: 'Họ tên gõ lại chưa đúng. Chưa xóa gì.' };
/** Tìm ra nhiều hơn chừng này thì gõ thêm cho rõ, đừng bắt quản trị dò cả trang. */
const MOST_FOUND = 50, SHORTEST_FIND = 2, LONGEST_FIND = 60, AUDIT_PAGE = 50;

export const note = (tx: Tx, admin: User, action: AuditAction, target: string) => tx`insert into audit_log (actor_id, action, target) values (${admin.id}, ${action}, ${target})`;

/** Danh sách ở trường xếp theo tên, rồi mới tới họ và tên đệm. */
const byCalledName = (a: SchoolStudent, b: SchoolStudent): number => {
  const [called, other] = [a, b].map(({ displayName }) => displayName.slice(displayName.lastIndexOf(' ') + 1)) as [string, string];
  return called.localeCompare(other, 'vi') || a.displayName.localeCompare(b.displayName, 'vi') || a.username.localeCompare(b.username);
};
const studentFields = (sql: Sql | Tx) => sql`u.id, u.display_name as "displayName", u.username, json_build_object('id', c.id, 'name', c.name) as class, u.must_change_password as "onFirstPassword", u.disabled_at is not null as locked`;
async function studentOf(sql: Sql | Tx, id: string): Promise<SchoolStudent> {
  const [row] = await sql<SchoolStudent[]>`select ${studentFields(sql)} from users u join classes c on c.id = u.class_id where u.id = ${id}`;
  return row!;
}

/** Phiên và các lần gõ sai của những em này. Quên mật khẩu thì thường đã gõ sai tới lúc bị chặn 15 phút. */
async function signOut(tx: Tx, { schoolCode }: User, students: readonly { id: string; username: string }[]): Promise<void> {
  const ids = students.map(({ id }) => id), accounts = students.flatMap(({ id, username }) => [`${schoolCode}/${username}`, `doi-mat-khau/${id}`]);
  await tx`delete from sessions where user_id in ${tx(ids)}`;
  await tx`delete from login_tries where account in ${tx(accounts)}`;
}

export function addStudentRoutes(routes: Hono<AdminEnv>, sql: Sql): void {
  routes.get('/school/classes', async (c) => c.json(await sql<SchoolClass[]>`
    select c.id, c.name, c.grade, c.school_year as "schoolYear", count(u.id)::int as students, (count(u.id) filter (where u.must_change_password))::int as "onFirstPassword", c.survey_open as "surveyOpen"
    from classes c left join users u on u.class_id = c.id and u.role = 'student' where c.school_id = ${c.get('admin').schoolId} group by c.id`
    .then((rows) => [...rows].sort((a, b) => b.schoolYear.localeCompare(a.schoolYear) || a.grade - b.grade || a.name.localeCompare(b.name, 'vi', { numeric: true })))));

  routes.get('/school/overview', async (c) => {
    const { schoolId } = c.get('admin'), year = schoolYearSchema.safeParse(c.req.query('year'));
    if (!year.success) throw new Failure('INVALID', SAY.year);
    const [row] = await sql<SchoolOverview[]>`
      with week as (select date_trunc('week', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh' as since),
        room as (select id from classes where school_id = ${schoolId} and school_year = ${year.data}),
        student as (select u.id, u.must_change_password from users u where u.role = 'student' and u.class_id in (select id from room))
      select (select count(*)::int from room) as classes, (select count(*)::int from student) as students, (select count(*)::int from student where not must_change_password) as "signedIn",
        (select count(*)::int from student s where exists (select 1 from step_attempts a, week where a.user_id = s.id and a.answered_at >= week.since) or exists (select 1 from submissions b, week where b.user_id = s.id and b.created_at >= week.since) or exists (select 1 from review_attempts r, week where r.user_id = s.id and r.started_at >= week.since)) as "activeThisWeek"`;
    return c.json(row!);
  });

  /** ?class= cho cả lớp, ?find= tìm trong cả trường. Bỏ dấu cả hai phía rồi mới so, nên gõ không dấu vẫn ra. */
  routes.get('/school/students', async (c) => {
    const admin = c.get('admin'), classId = c.req.query('class'), find = c.req.query('find');
    if (classId !== undefined) {
      const { id } = await classIn(sql, admin, classId);
      return c.json([...await sql<SchoolStudent[]>`select ${studentFields(sql)} from users u join classes c on c.id = u.class_id where c.id = ${id} and u.role = 'student'`].sort(byCalledName));
    }
    const wanted = plain((find ?? '').slice(0, LONGEST_FIND));
    if (wanted.length < SHORTEST_FIND) throw new Failure('INVALID', SAY.find);
    const everyone = await sql<SchoolStudent[]>`select ${studentFields(sql)} from users u join classes c on c.id = u.class_id where u.school_id = ${admin.schoolId} and u.role = 'student'`;
    return c.json(everyone.filter(({ displayName, username }) => plain(displayName).includes(wanted) || plain(username).includes(wanted)).sort(byCalledName).slice(0, MOST_FOUND));
  });
  routes.get('/school/students/:id', async (c) => c.json(await studentOf(sql, (await studentIn(sql, c.get('admin'), c.req.param('id'))).id)));

  /** Không kiểm trùng tên: đây chính là lối để thêm em thứ hai trùng cả họ tên và lớp, theo luật 10. Web hỏi lại trước khi gửi. */
  routes.post('/school/students', async (c) => {
    const admin = c.get('admin'), { success, data } = newStudentSchema.safeParse(await readBody(c));
    if (!success) throw new Failure('INVALID', SAY.shape);
    const displayName = nameOf(data.displayName), room = await classIn(sql, admin, data.classId), [secret] = await newSecrets(1);
    return c.json(await sql.begin(async (tx): Promise<AccountSlip> => {
      await lockSchool(tx, admin.schoolCode);
      const taken = new Set((await tx<{ username: string }[]>`select username from users where school_id = ${admin.schoolId}`).map(({ username }) => username)), username = usernameOf(displayName, taken, (below) => randomInt(below));
      const [made] = await tx<{ id: string }[]>`insert into users (school_id, class_id, role, username, display_name, password_hash) values (${admin.schoolId}, ${room.id}, 'student', ${username}, ${displayName}, ${secret!.hash}) returning id`;
      await note(tx, admin, 'add', made!.id);
      return { studentId: made!.id, displayName, className: room.name, username, password: secret!.password };
    }));
  });

  routes.patch('/school/students/:id', async (c) => {
    const admin = c.get('admin'), { success, data } = studentChangeSchema.safeParse(await readBody(c));
    if (!success) throw new Failure('INVALID', SAY.shape);
    const displayName = data.displayName === undefined ? undefined : nameOf(data.displayName);
    return c.json(await sql.begin(async (tx) => {
      await lockSchool(tx, admin.schoolCode);
      const now = await studentIn(tx, admin, c.req.param('id'));
      // Gửi lại đúng thứ đang có thì không ghi gì, để nhật ký chỉ có những lần đổi thật.
      if (displayName !== undefined && displayName !== now.displayName) { await tx`update users set display_name = ${displayName} where id = ${now.id}`; await note(tx, admin, 'rename', now.id); }
      if (data.classId !== undefined) { const room = await classIn(tx, admin, data.classId); if (room.id !== now.classId) { await tx`update users set class_id = ${room.id} where id = ${now.id}`; await note(tx, admin, 'move', now.id); } }
      if (data.locked !== undefined && data.locked !== now.locked) {
        await tx`update users set disabled_at = ${data.locked ? tx`now()` : null} where id = ${now.id}`;
        // Xóa phiên luôn: nếu không, mở khóa trong vòng 8 giờ thì máy cũ lại vào được mà không cần mật khẩu.
        if (data.locked) await signOut(tx, admin, [now]);
        await note(tx, admin, data.locked ? 'lock' : 'unlock', now.id);
      }
      return studentOf(tx, now.id);
    }));
  });

  routes.post('/school/students/:id/password', async (c) => {
    const admin = c.get('admin'), { id } = await studentIn(sql, admin, c.req.param('id')), [secret] = await newSecrets(1);
    return c.json(await sql.begin(async (tx): Promise<AccountSlip> => {
      const now = await studentIn(tx, admin, id);
      await tx`update users set password_hash = ${secret!.hash}, must_change_password = true where id = ${id}`;
      await signOut(tx, admin, [now]);
      await note(tx, admin, 'reset_password', id);
      return { studentId: id, displayName: now.displayName, className: (await classIn(tx, admin, now.classId)).name, username: now.username, password: secret!.password };
    }));
  });

  /** Xóa hẳn, không lấy lại được. Bài làm, XP và robot của em xóa theo nhờ khóa ngoại. Nhật ký chỉ còn một mã không tra ra được ai. */
  routes.post('/school/students/:id/delete', async (c) => {
    const admin = c.get('admin'), { displayName } = await readBody(c);
    await sql.begin(async (tx) => {
      const now = await studentIn(tx, admin, c.req.param('id'));
      if (typeof displayName !== 'string' || tidy(displayName).toLocaleLowerCase('vi') !== tidy(now.displayName).toLocaleLowerCase('vi')) throw new Failure('INVALID', SAY.wrongName);
      // Bảng này ghi theo tên đăng nhập chứ không theo mã, nên không tự xóa theo.
      await signOut(tx, admin, [now]);
      await tx`delete from users where id = ${now.id}`;
      await note(tx, admin, 'delete', now.id);
    });
    return c.body(null, 204);
  });

  /** Nhật ký của trường, mới nhất trước, mỗi lần 50 dòng. ?before= là mã của dòng cuối đang có. Việc làm bằng lệnh trên máy chủ thì không có actor, nên tìm trường qua tài khoản được nhắm tới. */
  routes.get('/school/audit', async (c) => {
    const { schoolId } = c.get('admin'), before = c.req.query('before') ?? '';
    if (!/^\d{0,15}$/.test(before)) throw new Failure('INVALID', SAY.shape);
    const rows = await sql<(Omit<AuditEntry, 'at'> & { at: Date })[]>`
      select a.id::text as id, a.created_at as at, w.display_name as actor, a.action, case when t.role = 'student' then t.display_name end as student, p.title as poll, case when a.action in ('roster', 'reissue') then a.target::int end as count, k.name as "className"
      from audit_log a left join users w on w.id = a.actor_id left join users t on t.id::text = a.target left join classes k on (a.action in ('survey_open', 'survey_close') and k.id::text = a.target) or (a.action in ('poll_open', 'poll_close') and k.id::text = split_part(a.target, '/', 2))
        left join polls p on a.action like 'poll%' and p.id::text = split_part(a.target, '/', 1)
      where (w.school_id = ${schoolId} or (a.actor_id is null and t.school_id = ${schoolId})) ${before ? sql`and a.id < ${before}` : sql``} order by a.id desc limit ${AUDIT_PAGE}`;
    return c.json(rows.map((row) => ({ ...row, at: row.at.toISOString() })) satisfies AuditEntry[]);
  });

  /** Cấp lại phiếu cho cả lớp, chỉ những em còn dùng mật khẩu nhà trường phát và không bị khóa. */
  routes.post('/school/classes/:id/slips', async (c) => {
    const admin = c.get('admin'), room = await classIn(sql, admin, c.req.param('id'));
    const waiting = (tx: Sql | Tx) => tx<{ id: string; displayName: string; username: string }[]>`select id, display_name as "displayName", username from users where class_id = ${room.id} and role = 'student' and must_change_password and disabled_at is null`;
    const secrets = await newSecrets((await waiting(sql)).length);
    return c.json(await sql.begin(async (tx): Promise<AccountSlip[]> => {
      await lockSchool(tx, admin.schoolCode);
      // Trong lúc băm có em vừa tự đặt mật khẩu: em đó đứng ngoài. for update để em đang đặt dở phải chờ.
      const ids = (await waiting(tx)).map(({ id }) => id), students = ids.length ? await tx<{ id: string; displayName: string; username: string }[]>`select id, display_name as "displayName", username from users where id in ${tx(ids)} and must_change_password for update` : [];
      if (!students.length) throw new Failure('INVALID', SAY.nobody);
      if (students.length > secrets.length) secrets.push(...await newSecrets(students.length - secrets.length));
      for (const [i, { id }] of students.entries()) await tx`update users set password_hash = ${secrets[i]!.hash} where id = ${id}`;
      await signOut(tx, admin, students);
      await note(tx, admin, 'reissue', String(students.length));
      return students.map(({ id, displayName, username }, i) => ({ studentId: id, displayName, className: room.name, username, password: secrets[i]!.password }));
    }));
  });
}

/** Họ tên viết đúng kiểu, hoặc báo vì sao không dùng được. Cùng luật với nhập danh sách. */
function nameOf(typed: string): string {
  const fault = nameFault(typed);
  if (fault) throw new Failure('INVALID', fault[0]!.toLocaleUpperCase('vi') + fault.slice(1));
  return properName(typed);
}
