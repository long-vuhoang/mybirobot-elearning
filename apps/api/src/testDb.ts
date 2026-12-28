/** PostgreSQL thật cho kiểm thử. Có TEST_DATABASE_URL thì dùng máy chủ đó, như trên CI; không thì tự mở một container rồi tắt khi xong. */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { connect, createTables, type Sql } from './db.ts';

const IMAGE = 'postgres:18-alpine', READY_MS = 30_000;
const docker = async (...args: string[]): Promise<string> => (await promisify(execFile)('docker', args)).stdout.trim();

export interface TestDb { sql: Sql; url: string; close(): Promise<void> }

async function openServer(): Promise<{ url: string; close(): Promise<void> }> {
  const given = process.env.TEST_DATABASE_URL;
  if (given) return { url: given, close: async () => undefined };
  // Chỉ mở cổng cho chính máy này, dữ liệu nằm trong bộ nhớ và mất khi tắt.
  const id = await docker('run', '--detach', '--rm', '--publish', '127.0.0.1::5432', '--tmpfs', '/var/lib/postgresql', '--env', 'POSTGRES_HOST_AUTH_METHOD=trust', IMAGE, '-c', 'fsync=off');
  const close = async (): Promise<void> => { await docker('stop', '--time', '1', id); };
  try {
    const url = `postgres://postgres@${(await docker('port', id, '5432/tcp')).split('\n')[0]}/postgres`;
    for (const began = Date.now(); ;) {
      const sql = connect(url);
      try { await sql`select 1`; return { url, close }; } catch (error) {
        if (Date.now() - began > READY_MS) throw error;
        await new Promise((resolve) => setTimeout(resolve, 100));
      } finally { await sql.end({ timeout: 0 }); }
    }
  } catch (error) { await close(); throw error; }
}

/** Mở một cơ sở dữ liệu mới tinh, đã có bảng. */
export async function openTestDb(): Promise<TestDb> {
  const server = await openServer(), admin = connect(server.url), name = `thu_${crypto.randomUUID().replaceAll('-', '')}`;
  await admin.unsafe(`create database ${name}`);
  const url = Object.assign(new URL(server.url), { pathname: `/${name}` }).href, sql = connect(url);
  await createTables(sql);
  return { sql, url, close: async () => { await sql.end({ timeout: 1 }); await admin.unsafe(`drop database ${name} with (force)`); await admin.end({ timeout: 1 }); await server.close(); } };
}
