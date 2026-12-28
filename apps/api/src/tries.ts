/** Chặn dò mật khẩu: mỗi tài khoản được sai 10 lần trong 15 phút, theo docs/02. Đếm trong cơ sở dữ liệu nên khởi động lại máy chủ không mất. */
import type { Sql } from './db.ts';

export const MAX_TRIES = 10;

/** Ghi một lần thử trước khi so mật khẩu. Trả false khi đã hết lượt.
 *  Ghi trước chứ không đợi biết sai: nếu không, gửi 100 yêu cầu cùng lúc thì cả 100 đều thấy còn lượt. */
export async function takeTry(sql: Sql, account: string): Promise<boolean> {
  return sql.begin(async (tx) => {
    // Các lần thử của cùng một tài khoản xếp hàng, tài khoản khác không phải chờ.
    await tx`select pg_advisory_xact_lock(hashtextextended(${account}, 0))`;
    const [row] = await tx<{ count: number }[]>`select count(*)::int as count from login_tries where account = ${account} and tried_at > now() - interval '15 minutes'`;
    if (row!.count >= MAX_TRIES) return false;
    await tx`insert into login_tries (account) values (${account})`;
    return true;
  });
}

/** Mật khẩu đúng thì xóa các lần thử của tài khoản đó, tiện thể dọn những lần đã quá hạn. */
export async function clearTries(sql: Sql, account: string): Promise<void> {
  await sql`delete from login_tries where id in (select id from login_tries where account = ${account} or tried_at < now() - interval '15 minutes' for update skip locked)`;
}
