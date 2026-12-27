import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { courseSchema, lessonSchema, policyPackSchema, policyVerifySchema } from 'contracts';
import { readPublicContent } from './public-content.ts';

const ROOT = join(import.meta.dirname, '..');
const CONTENT = join(ROOT, 'content');
const temp = mkdtempSync(join(tmpdir(), 'mybirobot-content-'));
after(() => rmSync(temp, { recursive: true }));

const json = (path: string): any => JSON.parse(readFileSync(path, 'utf8'));
const copy = (name: string): string => { const dir = join(temp, name); cpSync(CONTENT, dir, { recursive: true }); return dir; };
const validate = (dir: string) => spawnSync(process.execPath, [join(CONTENT, 'validate.mjs'), dir], { encoding: 'utf8' });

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
