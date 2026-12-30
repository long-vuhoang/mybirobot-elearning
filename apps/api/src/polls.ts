/** Phiếu khảo sát do trường tự soạn, luật ở docs/16. Ẩn danh như phiếu cuối chương: đếm từng đáp án theo lớp, không lưu của em nào. */
import { type Poll, type PollAsk, type PollDraft, type PollQuestion, type PollResult, pollDraftSchema, pollReplySchema, surveySwitchSchema } from 'contracts';
import { answersFault, optionsOf, OTHER_PRIVATE, POLL_LIMITS, pollFault, tidyPoll } from 'contracts/poll';
import { votesToShow } from 'contracts/report';
import { tidy } from 'contracts/roster';
import { Hono } from 'hono';
import { readBody, sessionOf } from './account.ts';
import type { Content } from './content.ts';
import type { Sql, Tx } from './db.ts';
import { Failure } from './failure.ts';
import { studentOf } from './learning.ts';
import { type AdminEnv, classIn } from './reach.ts';
import type { User } from './sessions.ts';
import { note } from './students.ts';
import { SAY_CONFIRM } from './surveys.ts';

/** Thêm một chút cho phần đầu của yêu cầu. */
export const MAX_PICTURE = POLL_LIMITS.pictureBytes + 1024;
const MOST_POLLS = 100;
const SAY = {
  shape: 'Dữ liệu gửi lên không đúng khuôn.',
  noPoll: 'Không tìm thấy phiếu này.',
  answered: 'Đã có học sinh trả lời nên không sửa câu hỏi được nữa. Nhân bản phiếu để sửa.',
  stillOpen: 'Phiếu đang mở. Tắt phiếu ở mọi lớp rồi mới sửa, để em đang trả lời không bị ghi nhầm đáp án.',
  tooMany: `Trường đã có ${MOST_POLLS} phiếu. Xóa bớt phiếu cũ rồi tạo tiếp.`,
  closed: 'Phiếu này không còn mở.',
  badPicture: 'Chỉ nhận hình GIF, PNG hoặc WebP, tối đa 2 MB.',
  noPicture: 'Phiếu chưa có hình tải lên.',
};
const isId = (id: string): boolean => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);

/** Xét những byte đầu của tệp, không tin tên tệp hay loại trình duyệt khai. SVG không có ở đây vì chứa được mã. */
function typeOf(bytes: Uint8Array): 'image/gif' | 'image/png' | 'image/webp' | null {
  const at = (from: number, text: string): boolean => [...text].every((letter, i) => bytes[from + i] === letter.charCodeAt(0));
  if (at(0, 'GIF87a') || at(0, 'GIF89a')) return 'image/gif';
  if (at(0, '\x89PNG\r\n\x1a\n')) return 'image/png';
  return at(0, 'RIFF') && at(8, 'WEBP') ? 'image/webp' : null;
}

/** Chưa ai trả lời, và không lớp nào đang mở. */
function mustBeEditable({ answered, classes }: Poll): void {
  if (answered) throw new Failure('INVALID', SAY.answered);
  if (classes.some(({ open }) => open)) throw new Failure('INVALID', SAY.stillOpen);
}

const readPolls = (sql: Sql | Tx, schoolId: string, id: string | null = null): Promise<Poll[]> => sql<Poll[]>`
  select p.id, p.title, p.picture, p.questions, coalesce(sum(c.answered), 0)::int as answered,
    coalesce(json_agg(json_build_object('id', c.class_id, 'open', c.open, 'answered', c.answered)) filter (where c.class_id is not null), '[]') as classes
  from polls p left join poll_classes c on c.poll_id = p.id where p.school_id = ${schoolId} ${id === null ? sql`` : sql`and p.id = ${id}`} group by p.id order by p.created_at desc, p.id`.then((rows) => [...rows]);
/** Giữ dòng của phiếu tới hết giao dịch, để em trả lời và quản trị sửa phiếu không chen vào nhau. Phiếu của trường khác thì như không tồn tại. */
async function pollIn(tx: Tx, { schoolId }: User, id: string): Promise<Poll> {
  const [held] = isId(id) ? await tx`select 1 from polls where id = ${id} and school_id = ${schoolId} for update` : [];
  if (!held) throw new Failure('NOT_FOUND', SAY.noPoll);
  return (await readPolls(tx, schoolId, id))[0]!;
}

export function pollRoutes(sql: Sql, content: Content): Hono {
  const routes = new Hono();

  /** Phiếu đang mở cho lớp mà em chưa được hỏi, cũ trước. */
  routes.get('/me/poll', async (c) => {
    const { user } = await studentOf(c, sql, content), [poll] = await sql<PollAsk[]>`
      select p.id, p.title, p.picture, p.questions from polls p join poll_classes c on c.poll_id = p.id and c.class_id = ${user.classId} and c.open
      where p.school_id = ${user.schoolId} and not exists (select 1 from poll_done d where d.poll_id = p.id and d.user_id = ${user.id}) order by p.created_at, p.id limit 1`;
    return c.json({ poll: poll ?? null });
  });

  routes.post('/me/polls/:id/answers', async (c) => {
    const { user } = await studentOf(c, sql, content), id = c.req.param('id'), { success, data } = pollReplySchema.safeParse(await readBody(c));
    if (!success) throw new Failure('INVALID', SAY.shape);
    if (!isId(id)) throw new Failure('NOT_FOUND', SAY.noPoll);
    const answers = data.answers?.map(({ other, ...rest }) => ({ ...rest, other: other === null ? null : tidy(other) })) ?? null;
    await sql.begin(async (tx) => {
      const [poll] = await tx<{ questions: PollQuestion[] }[]>`select questions from polls where id = ${id} and school_id = ${user.schoolId} for share`;
      if (!poll) throw new Failure('NOT_FOUND', SAY.noPoll);
      // Khóa dòng của lớp: hai em gửi cùng lúc thì cộng lần lượt, và không bao giờ khóa chéo nhau ở bảng đếm.
      const [room] = await tx<{ classId: string; open: boolean }[]>`select class_id as "classId", open from poll_classes where poll_id = ${id} and class_id = ${user.classId} for update`;
      if (!room?.open) throw new Failure('FORBIDDEN', SAY.closed);
      const fault = answers && answersFault(poll.questions, answers);
      if (fault) throw new Failure('INVALID', fault === 'private' ? OTHER_PRIVATE : SAY.shape);
      const { count: fresh } = await tx`insert into poll_done (poll_id, user_id) values (${id}, ${user.id}) on conflict do nothing`;
      if (!fresh || !answers) return;
      const votes = answers.flatMap(({ questionId, picks, other }) => [...picks, ...(other === null ? [] : [-1])].map((option) => ({ poll_id: id, class_id: room.classId, question_id: questionId, option })));
      await tx`insert into poll_votes ${tx(votes)} on conflict (poll_id, class_id, question_id, option) do update set votes = poll_votes.votes + 1`;
      const others = answers.flatMap(({ questionId, other }) => (other === null ? [] : [{ poll_id: id, class_id: room.classId, question_id: questionId, text: other }]));
      if (others.length) await tx`insert into poll_others ${tx(others)}`;
      await tx`update poll_classes set answered = answered + 1 where poll_id = ${id} and class_id = ${room.classId}`;
    });
    return c.body(null, 204);
  });

  /** Hình trường tải lên. Chỉ người của trường đó xem được. */
  routes.get('/polls/:id/picture', async (c) => {
    const { user } = await sessionOf(c, sql), id = c.req.param('id');
    const [picture] = isId(id) ? await sql<{ type: string; bytes: Uint8Array<ArrayBuffer> }[]>`select i.type, i.bytes from poll_pictures i join polls p on p.id = i.poll_id where p.id = ${id} and p.school_id = ${user.schoolId}` : [];
    if (!picture) throw new Failure('NOT_FOUND', SAY.noPicture);
    return c.body(picture.bytes, 200, { 'content-type': picture.type, 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" });
  });

  return routes;
}

export function addPollRoutes(routes: Hono<AdminEnv>, sql: Sql): void {
  /** Phiếu gửi lên đã gọn gàng và dùng được. */
  const draftOf = async (body: Record<string, unknown>): Promise<PollDraft> => {
    const { success, data } = pollDraftSchema.safeParse(body);
    if (!success) throw new Failure('INVALID', SAY.shape);
    const draft = tidyPoll(data), fault = pollFault(draft);
    if (fault) throw new Failure('INVALID', fault);
    return draft;
  };
  const json = (tx: Tx, questions: PollQuestion[]) => tx.json(questions as never);
  const roomFor = async (tx: Tx, { schoolId }: User): Promise<void> => {
    await tx`select 1 from schools where id = ${schoolId} for update`;
    const [row] = await tx<{ polls: number }[]>`select count(*)::int as polls from polls where school_id = ${schoolId}`;
    if (row!.polls >= MOST_POLLS) throw new Failure('INVALID', SAY.tooMany);
  };

  routes.get('/school/polls', async (c) => c.json(await readPolls(sql, c.get('admin').schoolId)));

  routes.post('/school/polls', async (c) => {
    const admin = c.get('admin'), { title, picture, questions } = await draftOf(await readBody(c));
    if (picture === 'own') throw new Failure('INVALID', SAY.noPicture);
    return c.json(await sql.begin(async (tx) => {
      await roomFor(tx, admin);
      const [made] = await tx<{ id: string }[]>`insert into polls (school_id, title, picture, questions) values (${admin.schoolId}, ${title}, ${picture}, ${json(tx, questions)}) returning id`;
      await note(tx, admin, 'poll_add', made!.id);
      return pollIn(tx, admin, made!.id);
    }));
  });

  routes.put('/school/polls/:id', async (c) => {
    const admin = c.get('admin'), { title, picture, questions } = await draftOf(await readBody(c));
    return c.json(await sql.begin(async (tx) => {
      const poll = await pollIn(tx, admin, c.req.param('id')), { id } = poll;
      mustBeEditable(poll);
      if (picture === 'own' && !(await tx`select 1 from poll_pictures where poll_id = ${id}`).length) throw new Failure('INVALID', SAY.noPicture);
      await tx`update polls set title = ${title}, picture = ${picture}, questions = ${json(tx, questions)} where id = ${id}`;
      await note(tx, admin, 'poll_edit', id);
      return pollIn(tx, admin, id);
    }));
  });

  routes.post('/school/polls/:id/copy', async (c) => {
    const admin = c.get('admin');
    return c.json(await sql.begin(async (tx) => {
      const { id, title, picture, questions } = await pollIn(tx, admin, c.req.param('id'));
      await roomFor(tx, admin);
      const end = ' (bản sao)', name = title.endsWith(end) ? title : `${title.slice(0, POLL_LIMITS.title - end.length)}${end}`;
      const [made] = await tx<{ id: string }[]>`insert into polls (school_id, title, picture, questions) values (${admin.schoolId}, ${name}, ${picture}, ${json(tx, questions)}) returning id`;
      await tx`insert into poll_pictures (poll_id, type, bytes) select ${made!.id}, type, bytes from poll_pictures where poll_id = ${id}`;
      await note(tx, admin, 'poll_add', made!.id);
      return pollIn(tx, admin, made!.id);
    }));
  });

  /** Thân yêu cầu là chính tệp hình. */
  routes.post('/school/polls/:id/picture', async (c) => {
    const admin = c.get('admin'), bytes = new Uint8Array(await c.req.arrayBuffer()), type = typeOf(bytes);
    if (!type || bytes.length > POLL_LIMITS.pictureBytes) throw new Failure('INVALID', SAY.badPicture);
    return c.json(await sql.begin(async (tx) => {
      const poll = await pollIn(tx, admin, c.req.param('id')), { id } = poll;
      mustBeEditable(poll);
      await tx`insert into poll_pictures (poll_id, type, bytes) values (${id}, ${type}, ${Buffer.from(bytes)}) on conflict (poll_id) do update set type = excluded.type, bytes = excluded.bytes`;
      await tx`update polls set picture = 'own' where id = ${id}`;
      return pollIn(tx, admin, id);
    }));
  });

  /** Xóa cả phiếu lẫn kết quả, không lấy lại được. */
  routes.post('/school/polls/:id/delete', async (c) => {
    const admin = c.get('admin');
    await sql.begin(async (tx) => { const { id } = await pollIn(tx, admin, c.req.param('id')); await tx`delete from polls where id = ${id}`; await note(tx, admin, 'poll_delete', id); });
    return c.body(null, 204);
  });

  /** Kết quả của mọi lớp từng được mở phiếu, hoặc ?class= cho một lớp. Mức 5 phiếu chặn ở đây. */
  routes.get('/school/polls/:id/result', async (c) => {
    const admin = c.get('admin'), id = c.req.param('id'), only = c.req.query('class'), [poll] = isId(id) ? await readPolls(sql, admin.schoolId, id) : [];
    if (!poll) throw new Failure('NOT_FOUND', SAY.noPoll);
    const wanted = only === undefined ? null : (await classIn(sql, admin, only)).id, names = new Map((await sql<{ id: string; name: string }[]>`select id, name from classes where school_id = ${admin.schoolId}`).map((room) => [room.id, room.name]));
    const { shown, leftOut } = votesToShow(poll.classes.filter((room) => wanted === null || room.id === wanted).map((room) => ({ id: room.id, name: names.get(room.id)!, votes: room.answered }))), rooms = shown.map((room) => room.id);
    const rows = rooms.length ? await sql<{ question: string; option: number; votes: number }[]>`select question_id as question, option, sum(votes)::int as votes from poll_votes where poll_id = ${id} and class_id in ${sql(rooms)} group by 1, 2` : [];
    const others = rooms.length ? await sql<PollResult['others']>`select id, question_id as "questionId", text from poll_others where poll_id = ${id} and class_id in ${sql(rooms)}` : [], votesFor = (question: string, option: number): number => rows.find((row) => row.question === question && row.option === option)?.votes ?? 0;
    return c.json({
      votes: shown.reduce((sum, { votes }) => sum + votes, 0), leftOut: leftOut.map(({ name }) => name),
      questions: rooms.length ? poll.questions.map((question) => ({ id: question.id, picks: optionsOf(question).map((_, option) => votesFor(question.id, option)), other: votesFor(question.id, -1) })) : null,
      others: [...others].sort((a, b) => a.text.localeCompare(b.text, 'vi') || a.id.localeCompare(b.id)),
    } satisfies PollResult);
  });

  /** Bỏ một câu không phù hợp ở ô "Khác...". Số đếm giữ nguyên. */
  routes.post('/school/polls/:id/others/:other/delete', async (c) => {
    const admin = c.get('admin'), other = c.req.param('other');
    await sql.begin(async (tx) => { const { id } = await pollIn(tx, admin, c.req.param('id')); if (isId(other)) await tx`delete from poll_others where id = ${other} and poll_id = ${id}`; });
    return c.body(null, 204);
  });

  /** Mở hay tắt phiếu cho một lớp. */
  routes.post('/school/polls/:id/classes/:room', async (c) => {
    const admin = c.get('admin'), body = await readBody(c), { success, data } = surveySwitchSchema.safeParse(body);
    if (!success) throw new Failure('INVALID', body.open === true ? SAY_CONFIRM : SAY.shape);
    return c.json(await sql.begin(async (tx) => {
      const { id, classes } = await pollIn(tx, admin, c.req.param('id')), room = await classIn(tx, admin, c.req.param('room'));
      if ((classes.find((one) => one.id === room.id)?.open ?? false) !== data.open) {
        await tx`insert into poll_classes (poll_id, class_id, open) values (${id}, ${room.id}, ${data.open}) on conflict (poll_id, class_id) do update set open = excluded.open`;
        await note(tx, admin, data.open ? 'poll_open' : 'poll_close', `${id}/${room.id}`);
      }
      return pollIn(tx, admin, id);
    }));
  });
}
