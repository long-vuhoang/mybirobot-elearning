/** Đăng nhập, đăng xuất, tài khoản, cài đặt và mật khẩu. */
import { introSchema, type Me, type Settings, settingsSchema } from 'contracts';
import { type Context, Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { levelOfGrade } from 'scoring';
import type { Sql } from './db.ts';
import { Failure } from './failure.ts';
import { hashPassword, isPassword, MAX_PASSWORD, MIN_PASSWORD } from './password.ts';
import { closeSession, findSession, findUser, openSession, type Session, type User } from './sessions.ts';
import { clearTries, takeTry } from './tries.ts';

/** Trình duyệt chỉ nhận cookie có tiền tố này khi nó Secure và thuộc đúng địa chỉ này, nên tên miền con không đặt đè được. */
const COOKIE = '__Host-phien', COOKIE_RULES = { httpOnly: true, secure: true, sameSite: 'Lax', path: '/' } as const;
const DEFAULT_SETTINGS: Settings = { theme: 'dark', textSize: 'normal', motion: 'full', sound: 'on' };

const SAY = {
  signIn: 'Cần đăng nhập lại.',
  wrong: 'Mã trường, tên đăng nhập hoặc mật khẩu chưa đúng.',
  tooMany: 'Nhập sai nhiều lần quá. Chờ 15 phút rồi thử lại, hoặc nhờ thầy cô đặt lại mật khẩu.',
  shape: 'Dữ liệu gửi lên không đúng khuôn.',
  currentWrong: 'Mật khẩu hiện tại chưa đúng.',
  tooShort: `Mật khẩu mới cần ít nhất ${MIN_PASSWORD} ký tự.`,
  tooLong: `Mật khẩu mới dài nhất ${MAX_PASSWORD} ký tự.`,
  same: 'Mật khẩu mới phải khác mật khẩu hiện tại.',
};

export function meOf(user: User): Me {
  return {
    id: user.id, displayName: user.displayName, username: user.username, role: user.role, school: { code: user.schoolCode, name: user.schoolName },
    class: user.classId === null ? null : { id: user.classId, name: user.className!, grade: user.grade!, level: levelOfGrade(user.grade!) },
    // Tài khoản tạo từ trước khi có thêm một cài đặt thì lấy giá trị mặc định.
    settings: { ...DEFAULT_SETTINGS, ...user.settings }, mustChangePassword: user.mustChangePassword, seen: user.seen,
  };
}

/** Thân yêu cầu phải là một object JSON. Đòi đúng kiểu nội dung, vì trang lạ chỉ gửi được biểu mẫu chứ không gửi được kiểu này. */
export async function readBody(c: Context): Promise<Record<string, unknown>> {
  if (!/^application\/json\b/i.test(c.req.header('content-type') ?? '')) throw new Failure('INVALID', SAY.shape);
  const text = await c.req.text();
  let body: unknown;
  try { body = JSON.parse(text); } catch { throw new Failure('INVALID', SAY.shape); }
  if (typeof body !== 'object' || body === null || Array.isArray(body)) throw new Failure('INVALID', SAY.shape);
  return body as Record<string, unknown>;
}
const isText = (value: unknown, longest: number): value is string => typeof value === 'string' && value.length > 0 && value.length <= longest;
/** PostgreSQL không lưu được ký tự 0 trong chữ. */
const isName = (value: unknown): value is string => isText(value, 64) && !value.includes('\0');

/** Phiên của yêu cầu này. Không có, đã hết hạn, hoặc tài khoản đã khóa thì báo đăng nhập lại. */
export async function sessionOf(c: Context, sql: Sql): Promise<Session> {
  const token = getCookie(c, COOKIE), session = token ? await findSession(sql, token) : null, shown = c.req.header('x-user-id');
  // Các tab dùng chung một phiên. Trang đang hiện học sinh này mà bạn khác đã đăng nhập ở tab khác thì không được ghi vào tài khoản bạn kia.
  if (!session || (shown !== undefined && shown !== session.user.id)) throw new Failure('UNAUTHENTICATED', SAY.signIn);
  return session;
}

export function accountRoutes(sql: Sql): Hono {
  const routes = new Hono();

  routes.post('/auth/login', async (c) => {
    const { schoolCode, username, password } = await readBody(c);
    // Sai khuôn cũng báo như sai mật khẩu: mọi lý do phải nghe giống nhau.
    if (!isName(schoolCode) || !isName(username) || !isText(password, MAX_PASSWORD)) throw new Failure('INVALID', SAY.wrong);
    const school = schoolCode.trim().toUpperCase(), name = username.trim().toLowerCase(), account = `${school}/${name}`;
    if (!(await takeTry(sql, account))) throw new Failure('RATE_LIMITED', SAY.tooMany);
    const user = await findUser(sql, school, name);
    if (!(await isPassword(user?.passwordHash ?? null, password)) || !user) throw new Failure('INVALID', SAY.wrong);
    await clearTries(sql, account);
    // Máy trường dùng chung: bạn sau đăng nhập đè lên thì phiên của bạn trước hết luôn.
    const before = getCookie(c, COOKIE);
    if (before) await closeSession(sql, before);
    // Không đặt hạn cho cookie, nên đóng trình duyệt là hết.
    setCookie(c, COOKIE, await openSession(sql, user.id), COOKIE_RULES);
    return c.json(meOf(user));
  });

  // Hết phiên rồi mà vẫn bấm Đăng xuất thì cũng là đã đăng xuất, không báo lỗi.
  routes.post('/auth/logout', async (c) => {
    const token = getCookie(c, COOKIE);
    if (token) await closeSession(sql, token);
    deleteCookie(c, COOKIE, COOKIE_RULES);
    return c.body(null, 204);
  });

  routes.get('/me', async (c) => c.json(meOf((await sessionOf(c, sql)).user)));

  routes.patch('/me/settings', async (c) => {
    const { user } = await sessionOf(c, sql), change = settingsSchema.partial().safeParse(await readBody(c));
    if (!change.success) throw new Failure('INVALID', SAY.shape);
    // Gộp ngay trong câu lệnh: hai tab đổi hai cài đặt cùng lúc thì không cái nào mất.
    const [saved] = await sql<{ settings: Partial<Settings> }[]>`update users set settings = settings || ${sql.json(change.data)} where id = ${user.id} returning settings`;
    return c.json({ ...DEFAULT_SETTINGS, ...saved!.settings });
  });

  routes.post('/me/seen', async (c) => {
    const { user } = await sessionOf(c, sql), intro = introSchema.safeParse((await readBody(c)).intro);
    if (!intro.success) throw new Failure('INVALID', SAY.shape);
    // Bấm hai lần hay mở hai tab thì vẫn chỉ ghi một lần.
    await sql`update users set seen = array_append(seen, ${intro.data}) where id = ${user.id} and not ${intro.data} = any(seen)`;
    return c.body(null, 204);
  });

  routes.post('/me/password', async (c) => {
    const { user, tokenHash } = await sessionOf(c, sql), { current, next } = await readBody(c);
    if (typeof next !== 'string' || typeof current !== 'string') throw new Failure('INVALID', SAY.shape);
    if (next.length < MIN_PASSWORD) throw new Failure('INVALID', SAY.tooShort);
    if (next.length > MAX_PASSWORD) throw new Failure('INVALID', SAY.tooLong);
    // Đếm riêng với đăng nhập: ngồi vào máy người khác bỏ quên mà dò ở đây thì không khóa được đường đăng nhập của họ.
    const account = `doi-mat-khau/${user.id}`;
    if (!(await takeTry(sql, account))) throw new Failure('RATE_LIMITED', SAY.tooMany);
    if (current.length > MAX_PASSWORD || !(await isPassword(user.passwordHash, current))) throw new Failure('INVALID', SAY.currentWrong);
    await clearTries(sql, account);
    if (next === current) throw new Failure('INVALID', SAY.same);
    const hash = await hashPassword(next);
    await sql.begin(async (tx) => {
      // Hai tab cùng đổi thì chỉ tab đầu được, tab sau đang cầm mật khẩu đã cũ.
      const changed = await tx`update users set password_hash = ${hash}, must_change_password = false where id = ${user.id} and password_hash = ${user.passwordHash}`;
      if (!changed.count) throw new Failure('INVALID', SAY.currentWrong);
      await tx`delete from sessions where user_id = ${user.id} and token_hash <> ${tokenHash}`;
    });
    return c.body(null, 204);
  });

  return routes;
}
