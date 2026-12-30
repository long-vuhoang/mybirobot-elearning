/** Thử tải: hai trường cùng lúc, mỗi trường 500 em, từ nhập danh sách tới học bài. Vừa đo thời gian, vừa soi có lẫn dữ liệu giữa hai trường không.
 *    npm run api:load            500 em mỗi trường, cần Docker, chừng một phút
 *    npm run api:load -- 100     ít hơn cho nhanh
 *    DATABASE_URL=... npm run api:load -- 500 https://dia-chi-web    đo một máy chủ đang chạy sẵn
 *  Hai cách đầu mở cơ sở dữ liệu tạm và máy chủ tạm, xong là xóa. Cách cuối tạo hai trường thử ngay trong cơ sở dữ liệu đó, nên từ chối khi đã có trường thật. */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import type { AccountSlip, AuditEntry, ClassRank, Me, RosterReply, SchoolClass, SchoolStudent, TheoryLesson } from 'contracts';
import { openContent } from './content.ts';
import { connect } from './db.ts';
import { DEMO_SCHOOL } from './demo.ts';
import { ADMIN_USERNAME, addSchool } from './schools.ts';
import { openTestDb, type TestDb } from './testDb.ts';

const COUNT = Math.min(500, Math.max(12, Number(process.argv[2]) || 500)), YEAR = '2026-2027', LESSON = 'thcs.c1.b1', PASSWORD = 'mat-khau-cua-em';
const say = (text: string): void => { process.stdout.write(`${text}\n`); };
const HO = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng'], DEM = ['Hà', 'Minh', 'Quang', 'Thu', 'Khánh', 'Gia', 'Bảo', 'Ngọc', 'Đức', 'Thanh'], TEN = ['My', 'An', 'Huy', 'Linh', 'Long', 'Nam', 'Trang', 'Phúc', 'Vy', 'Khoa'];

const site = process.argv[3], db = site ? await openLiveDb() : await openTestDb(), server = site ? null : spawn(process.execPath, [new URL('./server.ts', import.meta.url).pathname], { env: { ...process.env, DATABASE_URL: db.url, PORT: '0', SHOW_DRAFTS: '1' }, stdio: ['ignore', 'pipe', 'inherit'] });
async function openLiveDb(): Promise<Pick<TestDb, 'sql' | 'url' | 'close'>> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Đo máy chủ đang chạy thì cần DATABASE_URL của chính nó.');
  const sql = connect(url), real = await sql`select 1 from schools where code <> ${DEMO_SCHOOL} limit 1`;
  if (real.length) { await sql.end(); throw new Error('Cơ sở dữ liệu này đã có trường. Chỉ đo trên máy chủ chưa có ai dùng.'); }
  return { sql, url, close: () => sql.end({ timeout: 5 }) };
}
const wrong: string[] = [], times = new Map<string, number[]>();
const check = (right: boolean, what: string): void => { if (!right) wrong.push(what); };
try {
  const base = `${server ? `http://${(JSON.parse(String((await once(server.stdout, 'data'))[0])) as { listening: string }).listening}` : site!.replace(/\/$/, '')}/api/v1`;
  server?.stdout.resume();
  const call = async <T>(label: string, method: string, path: string, cookie: string, body?: object): Promise<{ status: number; data: T; cookie: string }> => {
    const began = performance.now(), response = await fetch(base + path, { method, headers: { cookie, 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) }), text = await response.text();
    times.set(label, [...times.get(label) ?? [], performance.now() - began]);
    return { status: response.status, data: (text ? JSON.parse(text) : null) as T, cookie: response.headers.getSetCookie()[0]?.split(';')[0] ?? '' };
  };
  const signIn = async (code: string, username: string, password: string, next: string): Promise<string> => {
    const { status, cookie } = await call('đăng nhập', 'POST', '/auth/login', '', { schoolCode: code, username, password });
    check(status === 200, `${code}/${username} không đăng nhập được: ${status}`);
    check((await call('đặt mật khẩu', 'POST', '/me/password', cookie, { current: password, next })).status === 204, `${code}/${username} không đặt được mật khẩu`);
    return cookie;
  };
  const steps = (openContent({ drafts: true }).theory(LESSON) as TheoryLesson).steps, answers = { attempts: steps.map(({ id, answer }) => ({ stepId: id, answer: 'min' in answer ? answer.min : answer.choice, correct: true, usedHint: false, at: new Date().toISOString() })) };

  // Hai trường có cùng danh sách, cùng tên lớp: chỗ dễ lẫn nhất.
  const rows = Array.from({ length: COUNT }, (_, i) => ({ line: i + 2, displayName: `${HO[i % 5]} ${DEM[Math.floor(i / 5) % 10]} ${TEN[Math.floor(i / 50)]}`, grade: '8', className: `8A${1 + (i % 12)}` }));
  const schools = await Promise.all(['TRUONGA', 'TRUONGB'].map(async (code) => { const { password } = await addSchool(db.sql, code, code); return { code, admin: await signIn(code, ADMIN_USERNAME, password!, 'mat-khau-quan-tri') }; }));
  const made = await Promise.all(schools.map(async ({ code, admin }) => { const { data } = await call<RosterReply>('nhập danh sách', 'POST', '/school/roster', admin, { schoolYear: YEAR, save: true, confirmed: true, rows }); check(data.slips.length === COUNT, `${code} chỉ tạo được ${data.slips.length} em`); return data.slips; }));
  say(`Hai trường nhập cùng lúc, mỗi trường ${COUNT} em: xong.`);

  await Promise.all(schools.flatMap(({ code }, which) => made[which]!.map(async ({ studentId, username, password, className }: AccountSlip) => {
    const cookie = await signIn(code, username, password, PASSWORD), { data: me } = await call<Me>('xem tài khoản', 'GET', '/me', cookie);
    check(me.id === studentId && me.school.code === code && me.class?.name === className, `${code}/${username} thấy tài khoản của người khác`);
    check((await call('gửi câu trả lời', 'POST', `/me/lessons/${LESSON}/attempts`, cookie, answers)).status === 200, `${code}/${username} không gửi được câu trả lời`);
    check((await call('xong bài', 'POST', `/me/lessons/${LESSON}/complete`, cookie)).status === 200, `${code}/${username} không xong được bài`);
    const { data: rank } = await call<ClassRank>('xếp hạng', 'GET', '/me/rank', cookie), mates = made[which]!.filter((one) => one.className === className).length;
    check(rank.rows?.length === mates && rank.rows.filter(({ me: mine }) => mine).length === 1, `${code}/${username} thấy ${rank.rows?.length} bạn, lớp có ${mates}`);
  })));
  say(`${2 * COUNT} em cùng đăng nhập, đặt mật khẩu, học một bài và xem xếp hạng: xong.`);

  for (const [which, { code, admin }] of schools.entries()) {
    const mine = new Set(made[which]!.map(({ studentId }) => studentId)), other = made[1 - which]![0]!, { data: classes } = await call<SchoolClass[]>('danh sách lớp', 'GET', '/school/classes', admin), { data: overview } = await call<{ students: number; signedIn: number; activeThisWeek: number }>('tổng quan', 'GET', `/school/overview?year=${YEAR}`, admin);
    check(overview.students === COUNT && overview.signedIn === COUNT && overview.activeThisWeek === COUNT, `${code} tổng quan sai: ${JSON.stringify(overview)}`);
    const seen = (await Promise.all(classes.map(async ({ id }) => (await call<SchoolStudent[]>('một lớp', 'GET', `/school/students?class=${id}`, admin)).data))).flat();
    check(seen.length === COUNT && seen.every(({ id }) => mine.has(id)), `${code} thấy học sinh trường khác`);
    check((await call<SchoolStudent[]>('tìm học sinh', 'GET', '/school/students?find=nguyen', admin)).data.every(({ id }) => mine.has(id)), `${code} tìm ra học sinh trường khác`);
    for (const [method, path, body] of [['GET', ''], ['PATCH', '', { locked: true }], ['POST', '/password'], ['POST', '/delete', { displayName: other.displayName }]] as const) check((await call('với sang trường khác', method, `/school/students/${other.studentId}${path}`, admin, body)).status === 404, `${code} với tới được ${method} ${path} của trường khác`);
    check((await call<AuditEntry[]>('nhật ký', 'GET', '/school/audit', admin)).data.length === 1, `${code} thấy nhật ký trường khác`);
  }

  say(`\n${'Việc'.padEnd(22)}${'số lần'.padStart(8)}${'giữa'.padStart(9)}${'95%'.padStart(9)}${'lâu nhất'.padStart(10)}   (mili giây)`);
  for (const [label, all] of times) { all.sort((a, b) => a - b); const at = (part: number): string => String(Math.round(all[Math.min(all.length - 1, Math.floor(part * all.length))]!)); say(`${label.padEnd(22)}${String(all.length).padStart(8)}${at(0.5).padStart(9)}${at(0.95).padStart(9)}${at(1).padStart(10)}`); }
  say(wrong.length ? `\nSAI ${wrong.length} chỗ:\n${wrong.slice(0, 20).join('\n')}` : '\nKhông lỗi, không lẫn dữ liệu.');
  if (wrong.length) process.exitCode = 1;
} finally { server?.kill('SIGTERM'); await db.close(); }
