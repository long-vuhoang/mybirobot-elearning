/** Từ danh sách đã kiểm tra thành lớp và tài khoản, luật 6 tới 11 ở docs/13. */
import type { AccountSlip, RosterClass, RosterImport, RosterReply } from 'contracts';
import type { Sql, Tx } from './db.ts';
import { usernameOf } from './naming.ts';
import { firstPassword, hashPassword } from './password.ts';
import { checkRoster, classKey, type Pupil, pupilKey } from './roster.ts';
import { lockSchool } from './schools.ts';
import type { User } from './sessions.ts';

/** Băm từng nhóm nhỏ: đang nhập 500 em thì bạn khác vẫn chen vào đăng nhập được, không phải chờ hết. */
const HASH_AT_ONCE = 8;
interface Secret { password: string; hash: string }
export async function newSecrets(count: number): Promise<Secret[]> {
  const secrets: Secret[] = [];
  while (secrets.length < count) secrets.push(...await Promise.all(Array.from({ length: Math.min(HASH_AT_ONCE, count - secrets.length) }, async () => { const password = firstPassword(); return { password, hash: await hashPassword(password) }; })));
  return secrets;
}

interface Plan { classes: RosterClass[]; added: Pupil[]; /** Lớp đã có, theo classKey. */ rooms: Map<string, { id: string; name: string }> }
/** So danh sách với những gì trường đang có trong năm học đó. */
async function planOf(sql: Sql | Tx, { schoolId }: User, schoolYear: string, pupils: readonly Pupil[]): Promise<Plan> {
  const rows = await sql<{ id: string; name: string; students: string[] }[]>`
    select c.id, c.name, coalesce(array_agg(u.display_name) filter (where u.role = 'student'), '{}') as students
    from classes c left join users u on u.class_id = c.id where c.school_id = ${schoolId} and c.school_year = ${schoolYear} group by c.id`;
  const rooms = new Map(rows.map(({ id, name }) => [classKey(name), { id, name }])), known = new Set(rows.flatMap(({ name, students }) => students.map((student) => pupilKey(student, name))));
  const classes = new Map<string, RosterClass>(), added: Pupil[] = [];
  for (const pupil of pupils) {
    const key = classKey(pupil.className), room = classes.get(key) ?? { name: rooms.get(key)?.name ?? pupil.className, grade: pupil.grade, added: 0, kept: 0 };
    classes.set(key, room);
    if (known.has(pupilKey(pupil.displayName, pupil.className))) room.kept++; else { room.added++; added.push(pupil); }
  }
  return { rooms, added, classes: [...classes.values()].sort((a, b) => a.grade - b.grade || a.name.localeCompare(b.name, 'vi', { numeric: true })) };
}

export async function importRoster(sql: Sql, admin: User, { schoolYear, save, rows }: RosterImport): Promise<RosterReply> {
  const { problems, pupils } = checkRoster(rows);
  if (problems.length) return { problems, classes: [], slips: [] };
  const seen = await planOf(sql, admin, schoolYear, pupils);
  if (!save || !seen.added.length) return { problems, classes: seen.classes, slips: [] };
  // Băm mất vài giây, nên làm trước khi mở giao dịch.
  const secrets = await newSecrets(seen.added.length);
  return sql.begin(async (tx) => {
    await lockSchool(tx, admin.schoolCode);
    // Trong lúc băm có thể người khác vừa nhập xong đúng tệp này, nên phải so lại.
    const { classes, added, rooms } = await planOf(tx, admin, schoolYear, pupils);
    if (added.length > secrets.length) secrets.push(...await newSecrets(added.length - secrets.length));
    if (!added.length) return { problems, classes, slips: [] };
    const missing = classes.filter(({ name }) => !rooms.has(classKey(name))).map(({ name, grade }) => ({ school_id: admin.schoolId, name, grade, school_year: schoolYear }));
    if (missing.length) for (const room of await tx<{ id: string; name: string }[]>`insert into classes ${tx(missing)} returning id, name`) rooms.set(classKey(room.name), room);
    const taken = new Set((await tx<{ username: string }[]>`select username from users where school_id = ${admin.schoolId}`).map(({ username }) => username));
    const made = added.map(({ displayName, className }, i) => { const username = usernameOf(displayName, taken), room = rooms.get(classKey(className))!; taken.add(username); return { displayName, username, room, ...secrets[i]! }; });
    const ids = new Map((await tx<{ id: string; username: string }[]>`
      insert into users ${tx(made.map(({ displayName, username, room, hash }) => ({ school_id: admin.schoolId, class_id: room.id, role: 'student', username, display_name: displayName, password_hash: hash })))} returning id, username`).map(({ id, username }) => [username, id]));
    await tx`insert into audit_log (actor_id, action, target) values (${admin.id}, 'roster', ${String(made.length)})`;
    return { problems, classes, slips: made.map(({ displayName, username, room, password }): AccountSlip => ({ studentId: ids.get(username)!, displayName, className: room.name, username, password })) };
  }) as Promise<RosterReply>;
}
