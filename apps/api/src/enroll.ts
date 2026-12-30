/** Từ danh sách đã kiểm tra thành lớp và tài khoản, luật 6 tới 11 ở docs/13. */
import { randomInt } from 'node:crypto';
import type { AccountSlip, RosterImport, RosterReply } from 'contracts';
import { checkRoster, classKey, type Pupil, planRoster, type RosterPlan, usernameOf } from 'contracts/roster';
import type { Sql, Tx } from './db.ts';
import { firstPassword, hashPassword } from './password.ts';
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

interface Plan extends RosterPlan { /** Lớp đã có trong năm học này, theo classKey. */ rooms: Map<string, { id: string; name: string }> }
/** So danh sách với những gì trường đang có. Lấy học sinh của mọi năm học, để nhận ra khi chọn nhầm năm. */
async function planOf(sql: Sql | Tx, { schoolId }: User, schoolYear: string, pupils: readonly Pupil[]): Promise<Plan> {
  const all = await sql<{ id: string; name: string; schoolYear: string; students: string[] }[]>`
    select c.id, c.name, c.school_year as "schoolYear", coalesce(array_agg(u.display_name) filter (where u.role = 'student'), '{}') as students
    from classes c left join users u on u.class_id = c.id where c.school_id = ${schoolId} group by c.id`;
  const here = all.filter((room) => room.schoolYear === schoolYear), enrolled = all.flatMap((room) => room.students.map((displayName) => ({ displayName, className: room.name, schoolYear: room.schoolYear })));
  return { ...planRoster(pupils, { rooms: here.map(({ name }) => name), enrolled }, schoolYear), rooms: new Map(here.map(({ id, name }) => [classKey(name), { id, name }])) };
}

export async function importRoster(sql: Sql, admin: User, { schoolYear, save, confirmed, rows }: RosterImport): Promise<RosterReply> {
  const { problems, pupils } = checkRoster(rows);
  if (problems.length) return { problems, warnings: [], classes: [], slips: [] };
  const seen = await planOf(sql, admin, schoolYear, pupils), waits = ({ added, warnings }: Plan): boolean => !added.length || (warnings.length > 0 && !confirmed);
  if (!save || waits(seen)) return { problems, warnings: seen.warnings, classes: seen.classes, slips: [] };
  // Băm mất vài giây, nên làm trước khi mở giao dịch.
  const secrets = await newSecrets(seen.added.length);
  return sql.begin(async (tx) => {
    await lockSchool(tx, admin.schoolCode);
    // Trong lúc băm có thể người khác vừa nhập xong đúng tệp này, nên phải so lại.
    const plan = await planOf(tx, admin, schoolYear, pupils), { classes, added, rooms, warnings } = plan;
    if (waits(plan)) return { problems, warnings, classes, slips: [] };
    if (added.length > secrets.length) secrets.push(...await newSecrets(added.length - secrets.length));
    const missing = classes.filter(({ name }) => !rooms.has(classKey(name))).map(({ name, grade }) => ({ school_id: admin.schoolId, name, grade, school_year: schoolYear }));
    if (missing.length) for (const room of await tx<{ id: string; name: string }[]>`insert into classes ${tx(missing)} returning id, name`) rooms.set(classKey(room.name), room);
    const taken = new Set((await tx<{ username: string }[]>`select username from users where school_id = ${admin.schoolId}`).map(({ username }) => username));
    const made = added.map(({ displayName, className }, i) => { const username = usernameOf(displayName, taken, (below) => randomInt(below)), room = rooms.get(classKey(className))!; taken.add(username); return { displayName, username, room, ...secrets[i]! }; });
    const ids = new Map((await tx<{ id: string; username: string }[]>`
      insert into users ${tx(made.map(({ displayName, username, room, hash }) => ({ school_id: admin.schoolId, class_id: room.id, role: 'student', username, display_name: displayName, password_hash: hash })))} returning id, username`).map(({ id, username }) => [username, id]));
    await tx`insert into audit_log (actor_id, action, target) values (${admin.id}, 'roster', ${String(made.length)})`;
    return { problems, warnings, classes, slips: made.map(({ displayName, username, room, password }): AccountSlip => ({ studentId: ids.get(username)!, displayName, className: room.name, username, password })) };
  }) as Promise<RosterReply>;
}
