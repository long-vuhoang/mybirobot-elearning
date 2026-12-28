/** Idempotency-Key: gửi lại cùng một yêu cầu thì nhận đúng câu trả lời cũ, không làm lần hai. */
import type { Context } from 'hono';
import type { Tx } from './db.ts';
import { Failure } from './failure.ts';

export interface Reply { status: 200 | 202; body: object }

/** Phải gọi khi đã giữ khóa của học sinh, để hai yêu cầu giống nhau tới cùng lúc không cùng chạy. Việc hỏng thì không nhớ, gửi lại là làm lại. */
export async function once(c: Context, tx: Tx, userId: string, work: () => Promise<Reply>): Promise<Reply> {
  const key = c.req.header('idempotency-key'), request = `${c.req.method} ${c.req.path}`;
  if (key === undefined) return work();
  if (!/^[\w-]{1,100}$/.test(key)) throw new Failure('INVALID', 'Idempotency-Key không hợp lệ.');
  const [known] = await tx<(Reply & { request: string })[]>`select request, status, body from replies where user_id = ${userId} and key = ${key}`;
  if (known && known.request !== request) throw new Failure('INVALID', 'Idempotency-Key đã dùng cho việc khác.');
  if (known) return known;
  const reply = await work();
  await tx`insert into replies (user_id, key, request, status, body) values (${userId}, ${key}, ${request}, ${reply.status}, ${tx.json(reply.body as never)})`;
  await tx`delete from replies where (user_id, key) in (select user_id, key from replies where created_at < now() - interval '7 days' limit 100 for update skip locked)`;
  return reply;
}
