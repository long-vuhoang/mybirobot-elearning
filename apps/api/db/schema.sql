-- PostgreSQL. Tên bảng và cột dùng tiếng Anh, giá trị hiển thị nằm ở web.
create type user_role as enum ('student', 'teacher', 'school_admin');
create type submission_status as enum ('provisional', 'verified', 'needs_teacher', 'failed');

create table schools (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{3,12}$'),
  name text not null
);

create table classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools on delete cascade,
  name text not null,                                  -- ví dụ 8A
  grade smallint not null check (grade between 5 and 12), -- lớp 1 đến 4 không thuộc phạm vi
  school_year text not null check (school_year ~ '^\d{4}-\d{4}$'),
  survey_open boolean not null default false,          -- nhà trường đang mở phiếu ý kiến cho lớp này
  unique (school_id, school_year, name)
);

create table users (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools on delete cascade,
  class_id uuid references classes,
  role user_role not null,
  username text not null check (username = lower(username)),
  display_name text not null,
  password_hash text not null,                         -- Argon2id
  must_change_password boolean not null default true,
  settings jsonb not null default '{"theme":"dark","textSize":"normal","motion":"full","sound":"on"}',
  seen text[] not null default '{}',                   -- phần làm quen đã qua: welcome, tour, build, playground. Học sinh mới thì trống
  disabled_at timestamptz,
  unique (school_id, username),
  check (role <> 'student' or class_id is not null)
);
create table teacher_classes (
  teacher_id uuid not null references users on delete cascade,
  class_id uuid not null references classes on delete cascade,
  primary key (teacher_id, class_id)
);

create table sessions (
  token_hash bytea primary key,                        -- chỉ lưu mã băm của token
  user_id uuid not null references users on delete cascade,
  expires_at timestamptz not null
);
create index on sessions (user_id);

-- Những lần thử mật khẩu gần đây, để chặn dò. account là "trường/tên đăng nhập" đúng như người dùng gõ, kể cả khi không có thật:
-- chỉ đếm tài khoản có thật thì nhìn vào việc bị khóa hay không là biết tên nào có thật.
create table login_tries (
  id bigint generated always as identity primary key,
  account text not null,
  tried_at timestamptz not null default now()
);
create index on login_tries (account, tried_at);
create index on login_tries (tried_at);

-- Một dòng cho mỗi bài đã mở với học sinh này. Xong một bài thì bài kế tiếp có dòng ngay, dù chưa học.
-- Nhờ vậy bài đã mở không khóa lại, kể cả khi máy chấm đưa bài thực hành trước đó về 0 sao.
create table lesson_progress (
  user_id uuid not null references users on delete cascade,
  lesson_id text not null,                             -- ví dụ thcs.c2.b2
  step_index smallint not null default 0,
  best_stars smallint check (best_stars between 0 and 3), -- null với bài lý thuyết và ôn chương
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

-- Nhật ký trả lời bài lý thuyết: không vào điểm chương. Dùng để tính XP, xét qua bài, chọn câu ôn và cho giáo viên biết chỗ khó.
create table step_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references users on delete cascade,
  lesson_id text not null,
  step_id text not null,
  content_version text not null,
  answer double precision,                             -- null: học sinh bỏ qua câu
  correct boolean not null,
  used_hint boolean not null default false,
  client_at timestamptz not null,                      -- giờ trả lời theo đồng hồ của máy học sinh, giữ nguyên để nhận ra lượt gửi lại và để xếp thứ tự
  answered_at timestamptz not null,                    -- giờ dùng để tính ngày và tuần: bằng client_at, hoặc giờ máy chủ nếu đồng hồ máy học sinh sai quá
  created_at timestamptz not null default now(),       -- lúc máy chủ nhận, có thể muộn hơn nhiều khi học lúc mất mạng
  check (answer is not null or not correct),
  unique (user_id, lesson_id, step_id, client_at)      -- gửi trùng thì on conflict do nothing
);

-- Chuỗi ngày học không có bảng riêng. Ngày đã học (giờ Việt Nam) lấy từ hai bảng:
--   select distinct (answered_at at time zone 'Asia/Ho_Chi_Minh')::date from step_attempts where user_id = $1 and correct
--   union select (created_at at time zone 'Asia/Ho_Chi_Minh')::date from submissions where user_id = $1;

-- Robot của em: màu, phụ kiện, sticker và nét vẽ. Chỉ để vẽ, không ảnh hưởng tới mô phỏng hay điểm.
create table robot_looks (
  user_id uuid not null references users on delete cascade,
  robot text not null check (robot in ('biped', 'arms')),
  look jsonb not null,                                 -- RobotLook trong packages/contracts
  updated_at timestamptz not null default now(),
  primary key (user_id, robot)
);

-- Bài thực hành đã nộp. Bảng này cũng là hàng đợi của máy chấm.
create table submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users on delete cascade,
  lesson_id text not null,
  content_version text not null,
  sdk_version text not null,
  payload jsonb not null,
  status submission_status not null default 'provisional',
  client_stars smallint not null check (client_stars between 0 and 3),
  stars smallint check (stars between 0 and 3),        -- do máy chủ ghi
  message text,
  tries smallint not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  graded_at timestamptz,
  graded_by uuid references users,                     -- chỉ có khi giáo viên chấm
  check (status <> 'verified' or stars is not null)
);
create index submissions_queue on submissions (created_at) where status = 'provisional';
create index on submissions (user_id, lesson_id, created_at desc);

-- Sổ XP: mỗi lần được cộng là một dòng, không sửa, không xóa. XP không phải điểm học tập.
-- Số XP tính bằng packages/scoring: stepXps từ step_attempts của cả bài, starXp khi máy chấm đã ghi stars.
-- Bài lý thuyết đã có completed_at thì chỉ là ôn lại: vẫn ghi step_attempts, không ghi thêm dòng nào ở đây.
-- Có sổ riêng thay vì tính lại mỗi lần, vì xếp hạng cần biết XP kiếm được lúc nào, và đổi công thức không được lấy lại XP đã cộng.
create table xp_awards (
  user_id uuid not null references users on delete cascade,
  lesson_id text not null,
  source text not null,                                -- mã câu, hoặc 'stars' cho bài thực hành
  best smallint not null check (best > 0),             -- XP cao nhất của nguồn này sau lần cộng
  gained smallint not null check (gained > 0 and gained <= best), -- phần hơn lần tốt nhất trước đó
  earned_at timestamptz not null,                      -- lúc học sinh trả lời hoặc nộp bài, không phải lúc máy chủ chấm
  -- Gửi trùng hoặc chấm lại ra cùng kết quả thì chèn bị trùng khóa: dùng on conflict do nothing.
  primary key (user_id, lesson_id, source, best)
);
create index on xp_awards (user_id, earned_at);
-- Tổng XP:           select coalesce(sum(gained), 0) from xp_awards where user_id = $1;
-- XP của tuần này:   thêm  and earned_at >= date_trunc('week', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh'

-- Xếp hạng tuần này trong lớp. Chỉ trả tên gọi (hai chữ cuối của họ tên), không trả mã hay tên đăng nhập của bạn khác:
--   select u.id = $1 as me, u.display_name, coalesce(sum(x.gained), 0) as xp, rank() over (order by coalesce(sum(x.gained), 0) desc)
--   from users u left join xp_awards x on x.user_id = u.id and x.earned_at >= date_trunc('week', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh'
--   where u.class_id = (select class_id from users where id = $1) and u.role = 'student' and u.disabled_at is null
--   group by u.id;
-- Ai có 0 XP thì hạng là null.

-- Câu trả lời của những yêu cầu ghi đã làm xong, theo Idempotency-Key. Mạng đứt đúng lúc máy chủ đang trả lời thì web gửi lại,
-- và phải nhận đúng câu trả lời cũ: làm lại từ đầu thì màn kết thúc báo 0 XP. Giữ bảy ngày.
create table replies (
  user_id uuid not null references users on delete cascade,
  key text not null check (length(key) <= 100),
  request text not null,                               -- lệnh và đường dẫn, để một khóa không dùng cho hai việc
  status smallint not null,
  body jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, key)
);
create index on replies (created_at);

create table review_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users on delete cascade,
  chapter_id text not null,                            -- ví dụ thcs.c2
  content_version text not null,
  question_ids text[] not null check (cardinality(question_ids) = 8),
  answers jsonb not null default '{}',                 -- { mã câu: câu trả lời theo thứ tự lựa chọn gốc }, mỗi câu ghi một lần. Đúng hay sai thì tính lại từ ngân hàng
  correct_count smallint check (correct_count between 0 and 8),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  check ((finished_at is null) = (correct_count is null))
);
create unique index one_open_review on review_attempts (user_id, chapter_id) where finished_at is null;

-- Phiếu ý kiến cuối chương, luật ở docs/16. Hai bảng rời nhau để không ai tra ra được em nào trả lời gì, kể cả người giữ cơ sở dữ liệu.
-- Bảng này chỉ để không hỏi lại: em đã trả lời hoặc bỏ qua. Không ghi giờ, và không cho biết là trả lời hay bỏ qua.
create table survey_done (
  user_id uuid not null references users on delete cascade,
  chapter_id text not null,
  primary key (user_id, chapter_id)
);
-- Đếm số phiếu giống hệt nhau, không lưu từng phiếu. Không có cột nào chỉ tới học sinh hay thời gian, đừng thêm.
create table opinions (
  class_id uuid not null references classes on delete cascade,
  chapter_id text not null,
  fit text not null check (fit in ('too_easy', 'right', 'hard', 'too_hard')),
  liking text not null check (liking in ('love', 'like', 'neutral', 'dislike')),
  more text not null check (more in ('yes', 'maybe', 'no')),
  helps text not null check (helps in ('a_lot', 'a_little', 'not_yet', 'not_taught')),
  votes integer not null default 1 check (votes > 0),
  primary key (class_id, chapter_id, fit, liking, more, helps)
);

-- Phiếu khảo sát do trường tự soạn, luật ở docs/16. Cũng ẩn danh: chỉ poll_done có mã học sinh, và nó không cho biết em trả lời gì, hay có trả lời không.
create table polls (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools on delete cascade,
  title text not null,
  picture text not null check (picture in ('kitten', 'robot', 'none', 'own')),
  questions jsonb not null,                            -- PollQuestion[]
  created_at timestamptz not null default now()
);
create table poll_pictures (
  poll_id uuid primary key references polls on delete cascade,
  type text not null check (type in ('image/gif', 'image/png', 'image/webp')),
  bytes bytea not null check (length(bytes) <= 2097152)
);
create table poll_classes (
  poll_id uuid not null references polls on delete cascade,
  class_id uuid not null references classes on delete cascade,
  open boolean not null,
  answered integer not null default 0,                 -- số phiếu có trả lời, không tính em bỏ qua
  primary key (poll_id, class_id)
);
create table poll_done (
  poll_id uuid not null references polls on delete cascade,
  user_id uuid not null references users on delete cascade,
  primary key (poll_id, user_id)
);
-- Đếm từng đáp án riêng, không giữ tổ hợp cả phiếu: nhiều câu tự soạn ghép lại thì đủ để đoán ra một em. option là -1 với ô "Khác...".
create table poll_votes (
  poll_id uuid not null references polls on delete cascade,
  class_id uuid not null references classes on delete cascade,
  question_id text not null,
  option smallint not null check (option >= -1),
  votes integer not null default 1 check (votes > 0),
  primary key (poll_id, class_id, question_id, option)
);
-- Chữ ở ô "Khác...". Mã ngẫu nhiên và không ghi giờ, để không biết ai gửi trước.
create table poll_others (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references polls on delete cascade,
  class_id uuid not null references classes on delete cascade,
  question_id text not null,
  text text not null
);

-- Việc của giáo viên và quản trị: đặt lại mật khẩu, nhập danh sách, chấm tay.
create table audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references users on delete set null,
  action text not null,
  target text not null,
  created_at timestamptz not null default now()
);

-- Máy chấm lấy việc và ghi kết quả ở apps/grader/src/queue.ts. Chạy được nhiều máy cùng lúc nhờ for update skip locked.
