/** Phiên đăng nhập. Trình duyệt giữ token trong cookie, cơ sở dữ liệu chỉ giữ mã băm: lộ cơ sở dữ liệu cũng không đăng nhập thay ai được. */
import { createHash, randomBytes } from 'node:crypto';
import type { Intro, Role, Settings } from 'contracts';
import type { Sql } from './db.ts';

export interface User {
  id: string; username: string; displayName: string; role: Role; settings: Partial<Settings>; passwordHash: string; mustChangePassword: boolean; seen: Intro[];
  schoolId: string; schoolCode: string; schoolName: string;
  classId: string | null; className: string | null; grade: number | null;
}
export interface Session { user: User; tokenHash: Buffer }

const hashOf = (token: string): Buffer => createHash('sha256').update(token).digest();

const userFields = (sql: Sql) => sql`
  u.id, u.username, u.display_name as "displayName", u.role, u.settings, u.password_hash as "passwordHash", u.must_change_password as "mustChangePassword", u.seen,
  s.id as "schoolId", s.code as "schoolCode", s.name as "schoolName", c.id as "classId", c.name as "className", c.grade`;

export async function findUser(sql: Sql, schoolCode: string, username: string): Promise<User | null> {
  const [user] = await sql<User[]>`
    select ${userFields(sql)} from users u join schools s on s.id = u.school_id left join classes c on c.id = u.class_id
    where s.code = ${schoolCode} and u.username = ${username} and u.disabled_at is null`;
  return user ?? null;
}

/** Mở phiên 8 giờ. Trả token để đặt vào cookie. */
export async function openSession(sql: Sql, userId: string): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  await sql`delete from sessions where token_hash in (select token_hash from sessions where expires_at < now() for update skip locked)`;
  await sql`insert into sessions (token_hash, user_id, expires_at) values (${hashOf(token)}, ${userId}, now() + interval '8 hours')`;
  return token;
}
export async function findSession(sql: Sql, token: string): Promise<Session | null> {
  const tokenHash = hashOf(token);
  const [user] = await sql<User[]>`
    select ${userFields(sql)} from sessions x join users u on u.id = x.user_id join schools s on s.id = u.school_id left join classes c on c.id = u.class_id
    where x.token_hash = ${tokenHash} and x.expires_at > now() and u.disabled_at is null`;
  return user ? { user, tokenHash } : null;
}
export async function closeSession(sql: Sql, token: string): Promise<void> {
  await sql`delete from sessions where token_hash = ${hashOf(token)}`;
}
