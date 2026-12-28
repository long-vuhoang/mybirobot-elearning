import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { courseSchema, lessonSchema, policyPackSchema, policyVerifySchema, verifyTaskSchema } from 'contracts';
import { contentTypeOf, readPublicContent } from './public-content.ts';

const ROOT = join(import.meta.dirname, '..');
const CONTENT = join(ROOT, 'content');
const temp = mkdtempSync(join(tmpdir(), 'mybirobot-content-'));
after(() => rmSync(temp, { recursive: true }));

const json = (path: string): any => JSON.parse(readFileSync(path, 'utf8'));
const copy = (name: string): string => { const dir = join(temp, name); cpSync(CONTENT, dir, { recursive: true }); return dir; };
const validate = (dir: string) => spawnSync(process.execPath, [join(CONTENT, 'validate.mjs'), dir], { encoding: 'utf8' });

test('câu hỏi thêm và ngưỡng qua bài: đúng khuôn thì nhận, sai thì báo', () => {
  const dir = copy('cau-hoi-them'), file = join(dir, 'lessons/thcs.c2.b2.json');
  const errors = (change: (lesson: any) => void): string => { const lesson = json(join(CONTENT, 'lessons/thcs.c2.b2.json')); change(lesson); writeFileSync(file, JSON.stringify(lesson)); return validate(dir).stderr; };
  const more = (lesson: any, n: number): void => { for (let i = 0; i < n; i++) lesson.steps.push({ ...lesson.steps[3], id: `them${i}`, bonus: true }); };
  assert.equal(errors((lesson) => { more(lesson, 2); lesson.passPercent = 65; }), '');
  assert.equal(lessonSchema.safeParse(json(file)).success, true);
  assert.match(errors((lesson) => more(lesson, 3)), /có 3 câu hỏi thêm, tối đa 2/);
  assert.match(errors((lesson) => { lesson.steps[1].bonus = true; lesson.steps[2].bonus = true; }), /có 3 bước, cần 4 hoặc 5, không kể câu hỏi thêm/);
  assert.match(errors((lesson) => { lesson.steps[0].bonus = true; }), /câu đoán không được là câu hỏi thêm/);
  assert.match(errors((lesson) => { lesson.passPercent = 0; }), /passPercent phải là số nguyên từ 1 đến 100/);
});
test('nội dung hiện tại không có lỗi', () => { const r = validate(CONTENT); assert.equal(r.status, 0, r.stderr); });

test('nội dung sai thì bộ kiểm tra thoát mã 1, nhờ vậy CI từ chối', () => {
  const dir = copy('sai');
  const file = join(dir, 'lessons/thcs.c2.b2.json');
  const lesson = json(file);
  lesson.sources = [];
  writeFileSync(file, JSON.stringify(lesson));
  const r = validate(dir);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /thcs\.c2\.b2: bài lý thuyết phải ghi nguồn/);
});

test('mọi tệp nội dung và policy khớp contracts', () => {
  for (const file of readdirSync(CONTENT)) if (/^course\..*\.json$/.test(file)) courseSchema.parse(json(join(CONTENT, file)));
  for (const dir of ['lessons', 'labs', 'banks']) {
    if (!existsSync(join(CONTENT, dir))) continue;
    for (const file of readdirSync(join(CONTENT, dir))) {
      const result = lessonSchema.safeParse(json(join(CONTENT, dir, file)));
      assert.ok(result.success, `${dir}/${file}: ${result.error?.message}`);
    }
  }
  for (const id of readdirSync(join(ROOT, 'policies'))) {
    const pack = policyPackSchema.parse(json(join(ROOT, 'policies', id, 'policy.json')));
    assert.equal(pack.id, id);
    policyVerifySchema.parse(json(join(ROOT, 'policies', id, pack.verify)));
  }
});

test('phần công khai bỏ banks và mọi thư mục lạ, nhưng phiên bản đổi khi chúng đổi', () => {
  const dir = copy('co-ngan-hang');
  const before = readPublicContent(dir);
  for (const secret of ['banks', 'nhap']) { mkdirSync(join(dir, secret), { recursive: true }); writeFileSync(join(dir, secret, 'thcs.c2.b6.json'), '{"bank":[]}'); }
  const { version, files } = readPublicContent(dir);
  assert.deepEqual([...files.keys()], [...before.files.keys()]);
  assert.ok(files.has('course.thcs.json') && files.has('lessons/thcs.c2.b2.json') && files.has('labs/thcs.c5.b2.json'));
  assert.notEqual(version, before.version);
});

test('bài kiểm định xuống trình duyệt không kèm đáp án; bài thực hành khác giữ nguyên từng byte', () => {
  const { files } = readPublicContent(CONTENT);
  let verifies = 0;
  for (const [path, data] of files) {
    if (!path.startsWith('labs/')) continue;
    const original = readFileSync(join(CONTENT, path)), lesson = JSON.parse(original.toString('utf8'));
    if (lesson.kind !== 'verify') { assert.ok(data.equals(original), path); continue; }
    verifies++;
    const { weakest } = verifyTaskSchema.parse(JSON.parse(data.toString('utf8')));
    assert.deepEqual(weakest, { question: lesson.weakest.question, options: lesson.weakest.options });
  }
  assert.ok(verifies > 0);
});
test('gói policy: phát phần để xem, không phát mạng nơ-ron hay tệp lạ; đổi gói thì đổi phiên bản, thêm gói thì có tên trong danh sách', () => {
  const dir = copy('co-policy'), packs = `${dir}-goi`, ids = (files: Map<string, Buffer>): string[] => JSON.parse(files.get('policies/index.json')!.toString('utf8')).map(({ id }: { id: string }) => id);
  cpSync(join(ROOT, 'policies'), packs, { recursive: true });
  const one = readPublicContent(dir, packs), { size } = one.files;
  assert.deepEqual(ids(one.files), readdirSync(packs));
  assert.ok(['verify.json', 'shapes.json', 'delayMs_3.f32'].every((file) => one.files.has(`policies/walk-default/${file}`)));
  const { program, ...measured } = json(join(packs, 'walk-default/verify.json'));
  assert.ok(program);
  assert.deepEqual(JSON.parse(one.files.get('policies/walk-default/verify.json')!.toString('utf8')), { ...measured, seconds: 8 }, 'có số giây, không có chương trình đo');
  for (const name of ['actor.onnx', 'config.json', 'ghi-chu.txt']) writeFileSync(join(packs, 'walk-default', name), 'x');
  const same = readPublicContent(dir, packs);
  assert.deepEqual([same.files.size, same.version], [size, one.version]);
  mkdirSync(join(packs, 'walk-hai'));
  writeFileSync(join(packs, 'walk-hai/policy.json'), JSON.stringify({ ...json(join(packs, 'walk-default/policy.json')), id: 'walk-hai' }));
  const two = readPublicContent(dir, packs);
  assert.deepEqual(ids(two.files), ['walk-default', 'walk-hai']);
  assert.notEqual(two.version, one.version);
  assert.deepEqual(ids(readPublicContent(CONTENT).files), readdirSync(join(ROOT, 'policies')), 'mặc định đọc thư mục policies cạnh content');
});
test('bài kiểm định có đáp án trỏ ra ngoài thì bị báo', () => {
  const dir = copy('kiem-dinh-sai'), file = join(dir, 'labs/thpt.c5.b2.json'), lesson = json(file);
  lesson.weakest.choice = 3; lesson.weakest.wrong = '';
  writeFileSync(file, JSON.stringify(lesson));
  assert.match(validate(dir).stderr, /thpt\.c5\.b2: weakest cần ít nhất hai lựa chọn[\s\S]*weakest thiếu correct hoặc wrong/);
});

test('hình động minh họa: xuống trình duyệt là địa chỉ có phiên bản, tệp lạ và tệp quá nặng bị báo', () => {
  const dir = copy('co-demo'), course = json(join(dir, 'course.thcs.json')), lesson = course.chapters[0].lessons[0];
  mkdirSync(join(dir, 'demos'), { recursive: true });
  const put = (name: string, bytes: number, used = name): string => { writeFileSync(join(dir, 'demos', name), Buffer.alloc(bytes)); lesson.demo = used; writeFileSync(join(dir, 'course.thcs.json'), JSON.stringify(course)); return validate(dir).stderr; };
  assert.equal(put('thcs.c1.b1.gif', 1000), '');
  const { version, files } = readPublicContent(dir), shown = JSON.parse(files.get('course.thcs.json')!.toString('utf8'));
  assert.equal(shown.chapters[0].lessons[0].demo, `/content/${version}/demos/thcs.c1.b1.gif`);
  assert.ok(files.has('demos/thcs.c1.b1.gif'));
  assert.deepEqual(['a.gif', 'a.webm', 'a.json'].map(contentTypeOf), ['image/gif', 'video/webm', 'application/json; charset=utf-8']);
  assert.match(put('thcs.c1.b1.gif', 2_000_000), /nặng 1953 KB, tối đa 1500 KB/);
  assert.match(put('la.gif', 10), /demo phải tên là thcs\.c1\.b1\.gif[\s\S]*demos\/thcs\.c1\.b1\.gif: không bài nào dùng/);
  assert.match(put('la.gif', 10, 'thcs.c1.b1.webm'), /thiếu tệp demos\/thcs\.c1\.b1\.webm/);
});
test('thiếu mô tả hoặc xưng hô sai thì bị báo', () => {
  const dir = copy('thieu-mo-ta'), course = json(join(dir, 'course.thpt.json')), [first, second] = course.chapters[0].lessons;
  delete first.purpose; second.outcome = 'Em tính được mô-men.';
  writeFileSync(join(dir, 'course.thpt.json'), JSON.stringify(course));
  const { stderr } = validate(dir);
  assert.match(stderr, /thpt\.c1\.b1: thiếu purpose/);
  assert.match(stderr, /thpt\.c1\.b2: outcome: THPT gọi học sinh là bạn/);
});
