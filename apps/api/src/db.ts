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
/** Thêm cột và bảng mới vào cơ sở dữ liệu tạo từ bản trước. Chạy lại nhiều lần không sao. */
export async function upgrade(sql: Sql): Promise<void> {
  await sql`alter table users add column if not exists seen text[] not null default '{}'`;
  await sql`create table if not exists robot_looks (user_id uuid not null references users on delete cascade, robot text not null check (robot in ('biped', 'arms')), look jsonb not null, updated_at timestamptz not null default now(), primary key (user_id, robot))`;
  await sql`alter table classes add column if not exists survey_open boolean not null default false`;
  await sql`create table if not exists survey_done (user_id uuid not null references users on delete cascade, chapter_id text not null, primary key (user_id, chapter_id))`;
  await sql`create table if not exists opinions (class_id uuid not null references classes on delete cascade, chapter_id text not null, fit text not null check (fit in ('too_easy', 'right', 'hard', 'too_hard')), liking text not null check (liking in ('love', 'like', 'neutral', 'dislike')), more text not null check (more in ('yes', 'maybe', 'no')), helps text not null check (helps in ('a_lot', 'a_little', 'not_yet', 'not_taught')), votes integer not null default 1 check (votes > 0), primary key (class_id, chapter_id, fit, liking, more, helps))`;
}
export async function hasTables(sql: Sql): Promise<boolean> {
  const [row] = await sql<{ found: boolean }[]>`select to_regclass('public.users') is not null as found`;
  return row!.found;
}
