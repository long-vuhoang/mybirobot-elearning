import { readFileSync } from 'node:fs';
import postgres from 'postgres';

export type Sql = postgres.Sql;
/** Đang ở trong một giao dịch. */
export type Tx = postgres.TransactionSql;

export const connect = (url: string): Sql => postgres(url, { onnotice: () => undefined });

/** Tạo bảng trong cơ sở dữ liệu trống. Hỏng giữa chừng thì không để lại bảng nào. */
export async function createTables(sql: Sql): Promise<void> {
  const schema = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8');
  await sql.begin((tx) => tx.unsafe(schema));
}
export async function hasTables(sql: Sql): Promise<boolean> {
  const [row] = await sql<{ found: boolean }[]>`select to_regclass('public.users') is not null as found`;
  return row!.found;
}
