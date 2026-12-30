/** Hàng đợi là bảng submissions. Nhiều máy chấm cùng lấy việc được, mỗi bài chỉ một máy cầm. */
import type { SubmissionPayload } from 'contracts';
import type postgres from 'postgres';
import { STAR_XP } from 'scoring';
import type { Verdict } from './verdict.ts';

/** Chấm hỏng chừng này lần thì thôi, giữ sao tạm và báo người vận hành. */
export const MAX_TRIES = 5;

export interface Job { id: string; userId: string; lessonId: string; payload: SubmissionPayload; clientStars: number; tries: number }

/** Lấy bài chờ lâu nhất. Máy chấm chết giữa chừng thì sau 5 phút bài đó tự về lại hàng. */
export async function takeJob(sql: postgres.Sql): Promise<Job | null> {
  const [job] = await sql<Job[]>`
    update submissions set locked_until = now() + interval '5 minutes', tries = tries + 1
    where id = (select id from submissions where status = 'provisional' and tries < ${MAX_TRIES} and (locked_until is null or locked_until < now()) order by created_at for update skip locked limit 1)
    returning id, user_id as "userId", lesson_id as "lessonId", payload, client_stars as "clientStars", tries`;
  return job ?? null;
}

/** Ghi sao chính thức, sửa lại tiến độ, và cộng XP cho những sao chưa từng được cộng. Trả false khi máy khác đã chấm xong bài này. */
export async function settle(sql: postgres.Sql, { id, userId, lessonId, tries }: Job, { stars, message }: Verdict): Promise<boolean> {
  return sql.begin(async (tx) => {
    // Cùng khóa với API (apps/api/src/learning.ts), để không chen vào lúc học sinh đang nộp bài khác.
    await tx`select pg_advisory_xact_lock(hashtextextended(${`hoc/${userId}`}, 0))`;
    const [done] = await tx<{ createdAt: Date }[]>`
      update submissions set status = 'verified', stars = ${stars}, message = ${message}, graded_at = now(), locked_until = null
      where id = ${id} and status = 'provisional' and tries = ${tries} returning created_at as "createdAt"`;
    if (!done) return false;
    const [best] = await tx<{ shown: number; official: number }[]>`
      select max(coalesce(stars, client_stars))::int as shown, coalesce(max(stars) filter (where status = 'verified'), 0)::int as official
      from submissions where user_id = ${userId} and lesson_id = ${lessonId}`;
    const { shown, official } = best!;
    // Còn 0 sao thì bài về trạng thái chưa xong. Các bài phía sau đã có dòng riêng nên không khóa lại, theo docs/06.
    await tx`update lesson_progress set best_stars = ${shown}, completed_at = ${shown > 0 ? tx`coalesce(completed_at, now())` : null}, updated_at = now() where user_id = ${userId} and lesson_id = ${lessonId}`;
    const [paid] = await tx<{ best: number }[]>`select coalesce(max(best), 0)::int as best from xp_awards where user_id = ${userId} and lesson_id = ${lessonId} and source = 'stars'`;
    const worth = official * STAR_XP, gained = worth - paid!.best;
    // XP tính vào lúc học sinh nộp, không phải lúc chấm xong: bài nộp tối Chủ nhật thuộc về tuần cũ.
    if (gained > 0) await tx`insert into xp_awards (user_id, lesson_id, source, best, gained, earned_at) values (${userId}, ${lessonId}, 'stars', ${worth}, ${gained}, ${done.createdAt})`;
    return true;
  });
}

/** Máy chấm hỏng chứ không phải bài sai: trả bài về hàng, chờ lâu dần rồi thử lại. Trả true khi đã hết lượt thử. */
export async function giveBack(sql: postgres.Sql, { id, tries }: Pick<Job, 'id' | 'tries'>): Promise<boolean> {
  const [row] = await sql<{ status: string }[]>`
    update submissions set locked_until = now() + ${tries * 10} * interval '1 second', status = case when tries >= ${MAX_TRIES} then 'failed'::submission_status else status end
    where id = ${id} and status = 'provisional' and tries = ${tries} returning status`;
  return row?.status === 'failed';
}

/** Còn bài nào phải chấm không, kể cả bài đang chờ tới lượt thử lại. */
export const hasWork = async (sql: postgres.Sql): Promise<boolean> => (await sql`select 1 from submissions where status = 'provisional' and tries < ${MAX_TRIES} limit 1`).length > 0;

/** Nhận lại ngay những bài mà máy chấm trước chết khi đang cầm. Chỉ dùng khi chắc chắn không còn máy chấm nào khác, nếu không hai máy chấm cùng một bài. */
export const adopt = async (sql: postgres.Sql): Promise<number> => (await sql`update submissions set locked_until = null where status = 'provisional' and locked_until > now()`).count;

export interface LogLine { submission?: string; lesson?: string; stars?: number; clientStars?: number; ms?: number; tries?: number; error?: string; gaveUp?: boolean }
export interface WorkOptions { grade(lessonId: string, payload: SubmissionPayload): Promise<Verdict>; log(line: LogLine): void; signal: AbortSignal; idleMs?: number; /** Báo đang cầm bài nào, null là vừa xong. */ onHold?(job: Pick<Job, 'id' | 'tries'> | null): void }

const rest = (ms: number, signal: AbortSignal): Promise<void> => new Promise((resolve) => { const done = (): void => { clearTimeout(timer); signal.removeEventListener('abort', done); resolve(); }, timer = setTimeout(done, ms); if (signal.aborted) done(); else signal.addEventListener('abort', done); });

/** Chấm mãi tới khi được bảo dừng. Đang chấm dở thì chấm nốt rồi mới dừng. */
export async function work(sql: postgres.Sql, { grade, log, signal, idleMs = 1000, onHold = () => undefined }: WorkOptions): Promise<void> {
  while (!signal.aborted) {
    let job: Job | null = null;
    // Mất cơ sở dữ liệu thì chờ rồi thử lại, không tắt máy chấm.
    try { job = await takeJob(sql); } catch (error) { log({ error: `không lấy được việc: ${(error as { code?: string }).code ?? (error as Error).name}` }); }
    if (!job) { await rest(idleMs, signal); continue; }
    const about = { submission: job.id, lesson: job.lessonId, clientStars: job.clientStars, tries: job.tries }, began = performance.now();
    onHold({ id: job.id, tries: job.tries });
    try {
      const verdict = await grade(job.lessonId, job.payload);
      await settle(sql, job, verdict);
      log({ ...about, stars: verdict.stars, ms: Math.round(performance.now() - began) });
    } catch (error) {
      const gaveUp = await giveBack(sql, job).catch(() => false);
      log({ ...about, error: (error as Error).message.slice(0, 500), gaveUp });
    }
    onHold(null);
  }
}
