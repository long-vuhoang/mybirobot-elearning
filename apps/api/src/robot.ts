/** Robot của em: bộ trang trí của từng học sinh, mỗi robot một bộ. */
import { type RobotLook, type RobotLooks, type RobotName, robotLookSchema, robotNameSchema } from 'contracts';
import { Hono } from 'hono';
import { readBody } from './account.ts';
import type { Content } from './content.ts';
import type { Sql } from './db.ts';
import { Failure } from './failure.ts';
import { studentOf } from './learning.ts';

export function robotRoutes(sql: Sql, content: Content): Hono {
  const routes = new Hono();

  routes.get('/me/robots', async (c) => {
    const { user } = await studentOf(c, sql, content), rows = await sql<{ robot: RobotName; look: RobotLook }[]>`select robot, look from robot_looks where user_id = ${user.id}`;
    return c.json({ biped: null, arms: null, ...Object.fromEntries(rows.map(({ robot, look }) => [robot, look])) } satisfies RobotLooks);
  });

  routes.put('/me/robots/:name', async (c) => {
    const { user } = await studentOf(c, sql, content), name = robotNameSchema.safeParse(c.req.param('name')), look = robotLookSchema.safeParse(await readBody(c));
    if (!name.success) throw new Failure('NOT_FOUND', 'Không có robot này.');
    if (!look.success) throw new Failure('INVALID', 'Bộ trang trí không đúng khuôn hoặc quá nhiều nét vẽ.');
    await sql`insert into robot_looks (user_id, robot, look) values (${user.id}, ${name.data}, ${sql.json(look.data as never)}) on conflict (user_id, robot) do update set look = excluded.look, updated_at = now()`;
    return c.body(null, 204);
  });

  return routes;
}
