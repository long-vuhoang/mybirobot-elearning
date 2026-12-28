/** Bản đồ module và phạm vi sửa. Nguồn là modules.json.
 *    node tools/modules.ts check           mã nguồn có đúng ranh giới trong modules.json không
 *    node tools/modules.ts scope [--base]  thay đổi hiện tại có nằm gọn trong một module không
 *    node tools/modules.ts impact <module> sửa module này thì những module nào có thể bị ảnh hưởng
 *    node tools/modules.ts docs            ghi lại bảng module trong ARCHITECTURE.md */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

export interface Module {
  id: string; what: string; paths: string[];
  /** Tệp mà module khác được import. */
  entry: string[];
  /** Module được phép dùng. */
  uses: string[];
  /** Thư viện ngoài được phép dùng. */
  npm: string[];
  /** Nhiều nơi dựa vào: sửa là phải được duyệt. */
  shared?: boolean;
  /** Mã của bên khác, không soi bên trong. */
  vendor?: boolean;
  /** Không dùng DOM, không dùng Node. */
  pure?: boolean;
  /** Được sửa kèm mọi việc. */
  companion?: boolean;
}
export interface Approval { branch: string; modules: string[]; reason: string; approvedBy: string; date: string }

const ROOT = join(import.meta.dirname, '..');
const text = (path: string): string => readFileSync(join(ROOT, path), 'utf8');
const git = (...args: string[]): string[] => execFileSync('git', ['-c', 'core.quotepath=off', ...args], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 }).split('\n').filter(Boolean);
export const { modules: MODULES, trunk: TRUNK } = JSON.parse(text('modules.json')) as { modules: Module[]; trunk: string };

/** `*` là một đoạn đường dẫn, `**` là mọi cấp, `{a,b}` là một trong hai. */
export function matches(pattern: string, path: string): boolean {
  const source = pattern.replace(/[.+^$()|[\]\\]/g, '\\$&').replace(/\{([^}]*)\}/g, (_, list: string) => `(${list.replaceAll(',', '|')})`).replace(/\*\*|\*/g, (star) => (star === '**' ? '.*' : '[^/]*'));
  return new RegExp(`^${source}$`).test(path);
}
const ownersOf = (path: string): Module[] => MODULES.filter((module) => module.paths.some((pattern) => matches(pattern, path)));
const byId = (id: string): Module => MODULES.find((module) => module.id === id) ?? fail(`Không có module "${id}". Có: ${MODULES.map((m) => m.id).join(', ')}`);
function fail(message: string): never { console.error(message); process.exit(1); }

/** Mọi module dựa vào id, trực tiếp hoặc qua module khác. */
export function dependentsOf(id: string, modules = MODULES): string[] {
  const found = new Set<string>(), queue = [id];
  for (let next = queue.pop(); next; next = queue.pop()) for (const module of modules) if (module.uses.includes(next) && !found.has(module.id)) { found.add(module.id); queue.push(module.id); }
  return modules.filter((module) => found.has(module.id)).map((module) => module.id);
}

const IMPORT = /(?:\bfrom\s*|\bimport\s*\(?\s*|@import\s+)['"]([^'"\n]+)['"]/g;
const withoutComments = (code: string): string => code.replace(/(^|\s)\/\*[\s\S]*?\*\//g, '$1').replace(/^\s*\/\/.*$/gm, '');
/** Tên gói trong kho, ví dụ "ui", "lessons/solutions" hay "game-sim", thành tệp thật. */
function workspaceFile(name: string): string | null {
  const [folder, ...rest] = name.split('/'), home = [`packages/${folder}`, `game/${folder!.replace(/^game-/, '')}`].find((path) => existsSync(join(ROOT, path, 'package.json')));
  if (!folder || !home) return null;
  const manifest = `${home}/package.json`;
  const target = (JSON.parse(text(manifest)) as { exports?: Record<string, string | { default: string }> }).exports?.[rest.length ? `./${rest.join('/')}` : '.'];
  return target ? normalize(`${home}/${typeof target === 'string' ? target : target.default}`) : home;
}

/** Lỗi ranh giới của một tệp. Tách riêng để kiểm thử được mà không cần tạo tệp. */
export function importErrors(path: string, code: string, modules = MODULES): string[] {
  const owner = modules.find((module) => module.paths.some((pattern) => matches(pattern, path)));
  if (!owner || owner.vendor) return [];
  const errors: string[] = [], isTest = owner.companion || /\.test\./.test(path);
  for (const [, name] of withoutComments(code).matchAll(IMPORT)) {
    const file = name!.startsWith('.') ? normalize(join(dirname(path), name!)) : workspaceFile(name!);
    if (!file) {
      if (!(isTest && name!.startsWith('node:')) && !owner.npm.some((allowed) => matches(allowed, name!) || name!.startsWith(`${allowed}/`))) errors.push(`${path}: module ${owner.id} chưa được phép dùng thư viện "${name}"`);
      continue;
    }
    if (/lessons\/src\/solutions/.test(file) && owner.id !== 'rules' && !isTest) errors.push(`${path}: không được import lời giải của SDK`);
    if (/content\/banks/.test(file)) errors.push(`${path}: không được import ngân hàng câu ôn`);
    const target = modules.find((module) => module.paths.some((pattern) => matches(pattern, file)));
    if (!target) errors.push(`${path}: "${name}" không thuộc module nào`);
    else if (target !== owner) {
      if (!owner.uses.includes(target.id)) errors.push(`${path}: module ${owner.id} chưa được phép dùng ${target.id} ("${name}")`);
      else if (!target.entry.some((pattern) => matches(pattern, file))) errors.push(`${path}: chỉ được vào ${target.id} qua cổng ${target.entry.join(', ')} ("${name}")`);
    }
  }
  if (owner.pure && !isTest && /\b(document|window|process|Buffer|require)\s*[.(]/.test(withoutComments(code))) errors.push(`${path}: module ${owner.id} không được dùng DOM hay Node`);
  return errors;
}

/** Kiểu dáng: mỗi lớp CSS và mỗi hiệu ứng có một chủ, màu chỉ khai báo ở ui. */
function styleErrors(files: string[]): string[] {
  const errors: string[] = [], home = new Map<string, string>(), sheets = files.filter((path) => path.endsWith('.css') && !ownersOf(path)[0]?.vendor && !path.startsWith('reference/'));
  const classesIn = (css: string): Set<string> => new Set([...css.replace(/\{[^{}]*\}/g, '{}').matchAll(/\.([a-z][\w-]*)/g)].map((m) => m[1]!));
  const ordered = [...sheets].sort((a, b) => Number(b.startsWith('packages/ui/')) - Number(a.startsWith('packages/ui/')));
  for (const path of ordered) {
    const css = withoutComments(text(path)), owner = ownersOf(path)[0]!.id;
    for (const name of [...classesIn(css), ...[...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => `@${m[1]}`)]) {
      const first = home.get(name) ?? owner;
      home.set(name, first);
      if (first !== owner && first !== 'ui') errors.push(`${path}: lớp "${name}" đã thuộc ${first}`);
      if (first !== owner && name.startsWith('@')) errors.push(`${path}: hiệu ứng "${name}" đã có ở ${first}`);
    }
    if (owner !== 'ui' && /#[0-9a-f]{3,8}\b/i.test(css)) errors.push(`${path}: mã màu phải khai báo ở packages/ui`);
  }
  for (const path of files.filter((file) => file.endsWith('.tsx'))) {
    const code = withoutComments(text(path)), owner = ownersOf(path)[0]!.id;
    for (const [, value] of code.matchAll(/className=(?:"|\{`|\{[^}]*?')([^"`']+)/g)) for (const name of value!.split(/\s+/)) {
      const first = home.get(name);
      if (first && first !== owner && first !== 'ui') errors.push(`${path}: dùng lớp "${name}" của ${first}`);
    }
    if (owner !== 'ui' && /["'`]#[0-9a-f]{3,8}["'`]/i.test(code)) errors.push(`${path}: mã màu phải khai báo ở packages/ui`);
  }
  return errors;
}

function mapErrors(files: string[]): string[] {
  const errors: string[] = [];
  for (const path of files) { const owners = ownersOf(path); if (owners.length !== 1) errors.push(`${path}: ${owners.length ? `thuộc cả ${owners.map((m) => m.id).join(' và ')}` : 'chưa thuộc module nào, thêm vào modules.json'}`); }
  for (const module of MODULES) {
    for (const id of module.uses) byId(id);
    if (dependentsOf(module.id).includes(module.id)) errors.push(`${module.id}: phụ thuộc vòng tròn`);
    const code = files.filter((path) => /\.(m?ts|tsx|m?js|css)$/.test(path) && ownersOf(path)[0] === module && path !== SAMPLES).map((path) => [path, withoutComments(text(path))] as const);
    const used = new Set(code.flatMap(([path, source]) => [...source.matchAll(IMPORT)].flatMap(([, name]) => { const file = name!.startsWith('.') ? normalize(join(dirname(path), name!)) : workspaceFile(name!); return file ? ownersOf(file).map((m) => m.id) : []; })));
    for (const id of module.uses) if (!used.has(id)) errors.push(`${module.id}: khai báo dùng ${id} nhưng không dùng, bỏ khỏi modules.json`);
  }
  return errors;
}

/** Tệp kiểm thử của chính công cụ này chứa câu import mẫu trong chuỗi, nên không soi. */
const SAMPLES = 'tools/modules.test.ts';
const tracked = (): string[] => git('ls-files', '--cached', '--others', '--exclude-standard').filter((path) => existsSync(join(ROOT, path)));
export function check(): string[] {
  const files = tracked(), code = files.filter((path) => /\.(m?ts|tsx|m?js|css)$/.test(path));
  const errors = [...mapErrors(files), ...code.filter((path) => path !== SAMPLES).flatMap((path) => importErrors(path, text(path))), ...styleErrors(files)];
  if (text('ARCHITECTURE.md') !== withTable(text('ARCHITECTURE.md'))) errors.push('ARCHITECTURE.md: bảng module đã cũ, chạy npm run docs:modules');
  return errors;
}

export interface Verdict { main: string | null; touched: string[]; needApproval: { id: string; why: string }[] }
/** Việc nào cần duyệt: module thứ hai trở đi, module dùng chung, và cổng của module đang có nơi khác dùng. */
export function judge(paths: string[], approved: string[], modules = MODULES): Verdict {
  const owner = (path: string): Module | undefined => modules.find((module) => module.paths.some((pattern) => matches(pattern, path)));
  const counts = new Map<string, number>();
  for (const path of paths) { const module = owner(path); if (module && !module.companion) counts.set(module.id, (counts.get(module.id) ?? 0) + 1); }
  const touched = [...counts.keys()], find = (id: string): Module => modules.find((module) => module.id === id)!;
  const free = touched.filter((id) => !find(id).shared && !approved.includes(id)).sort((a, b) => counts.get(b)! - counts.get(a)!), main = free[0] ?? null;
  const needApproval = touched.filter((id) => !approved.includes(id)).flatMap((id) => {
    if (find(id).shared) return [{ id, why: 'module dùng chung' }];
    if (id !== main) return [{ id, why: `ngoài module chính ${main}` }];
    const gate = paths.find((path) => owner(path)?.id === id && find(id).entry.some((pattern) => matches(pattern, path)));
    return gate && dependentsOf(id, modules).length ? [{ id, why: `sửa cổng ${gate}` }] : [];
  });
  return { main, touched, needApproval };
}

function scope(base?: string): void {
  const branch = process.env.GITHUB_HEAD_REF || git('rev-parse', '--abbrev-ref', 'HEAD')[0]!;
  const from = base ?? (branch === TRUNK ? 'HEAD' : git('merge-base', TRUNK, 'HEAD')[0]!);
  const paths = [...new Set([...git('diff', '--name-only', '--no-renames', from), ...git('ls-files', '--others', '--exclude-standard')])].filter((path) => path !== 'approvals.json');
  const approvals = (JSON.parse(text('approvals.json')) as Approval[]).filter((approval) => approval.branch === branch);
  const { touched, needApproval } = judge(paths, approvals.flatMap((approval) => approval.modules));
  console.log(`Nhánh ${branch}: ${paths.length} tệp thay đổi, thuộc ${touched.join(', ') || 'không module nào'}.`);
  if (approvals.length) console.log(`Đã duyệt: ${approvals.map((a) => `${a.modules.join(', ')} (${a.approvedBy}, ${a.date})`).join('; ')}.`);
  if (!needApproval.length) { console.log('Nằm trong phạm vi.'); return; }
  console.error('\nCần chủ dự án duyệt trước khi đi tiếp:');
  for (const { id, why } of needApproval) { const hit = dependentsOf(id); console.error(`- ${id}: ${why}. ${hit.length ? `Có thể ảnh hưởng: ${hit.join(', ')}.` : 'Không module nào dựa vào nó.'}`); }
  fail('\nCách xin duyệt: mục "Khi phải sửa ngoài module" trong CONTRIBUTING.md.');
}

const START = '<!-- bảng module: sinh từ modules.json bằng npm run docs:modules -->', END = '<!-- hết bảng module -->';
function withTable(document: string): string {
  const kind = (m: Module): string => (m.companion ? 'Kèm' : m.shared ? 'Chung' : 'Riêng');
  const rows = MODULES.map((m) => `| \`${m.id}\` | ${kind(m)} | ${m.what} | ${m.uses.map((id) => `\`${id}\``).join(', ') || 'Không'} |`);
  const table = ['| Module | Mức | Việc | Được dùng |', '|---|---|---|---|', ...rows].join('\n');
  return document.replace(new RegExp(`${START}[\\s\\S]*?${END}`), () => `${START}\n${table}\n${END}`);
}

if (process.argv[1] === import.meta.filename) {
  const [command, argument, value] = process.argv.slice(2);
  if (command === 'check') { const errors = check(); if (errors.length) fail(`${errors.length} lỗi ranh giới:\n- ${errors.join('\n- ')}`); console.log(`${MODULES.length} module, ranh giới đúng.`); }
  else if (command === 'scope') scope(argument === '--base' ? value : undefined);
  else if (command === 'impact') { const module = byId(argument ?? ''); console.log(`${module.id}: ${module.what}\nDùng: ${module.uses.join(', ') || 'không gì cả'}\nCó thể bị ảnh hưởng khi sửa: ${dependentsOf(module.id).join(', ') || 'không module nào'}`); }
  else if (command === 'docs') { writeFileSync(join(ROOT, 'ARCHITECTURE.md'), withTable(text('ARCHITECTURE.md'))); console.log('Đã ghi bảng module vào ARCHITECTURE.md.'); }
  else fail('Dùng: node tools/modules.ts check | scope [--base <nhánh>] | impact <module> | docs');
}
