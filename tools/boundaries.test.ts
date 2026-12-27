/** Quy tắc phụ thuộc trong docs/02. Gói SDK giữ nguyên bản nên không kiểm tra ở đây. */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const ROOT = join(import.meta.dirname, '..');
const SDK = ['mybirobot-sdk', 'sim-core', 'viewer-adapter', 'blockly-bridge', 'lessons'];
const IMPORT = /(?:\bfrom\s*|\bimport\s*\(?\s*|new URL\(\s*)['"]([^'"]+)['"]/g;

const RULES: { where: string; allowed?: RegExp; banned?: RegExp; noPlatform?: boolean }[] = [
  { where: 'packages/contracts/src', allowed: /^(\.\/|zod$)/, noPlatform: true },
  { where: 'packages/scoring/src', allowed: /^\.\//, noPlatform: true },
  { where: 'packages/lab2d/src', allowed: /^\.\//, noPlatform: true },
  { where: 'packages/ui/src', allowed: /^(\.\.?\/|contracts$|react(\/|$)|@fontsource\/)/ },
  { where: 'apps/web/src', banned: /solutions|content\/banks|(^|\/)banks\// },
  { where: 'apps/api', banned: new RegExp(`^(${SDK.join('|')})(/|$)|packages/(${SDK.join('|')})/`) },
];

const importsOf = (code: string): string[] => [...code.matchAll(IMPORT)].map((m) => m[1]!);
const breaks = (rule: (typeof RULES)[number], name: string): boolean => (rule.allowed ? !rule.allowed.test(name) : false) || (rule.banned?.test(name) ?? false);

for (const rule of RULES) {
  test(`${rule.where} giữ đúng ranh giới`, () => {
    const wrong: string[] = [];
    for (const path of readdirSync(join(ROOT, rule.where), { recursive: true, encoding: 'utf8' })) {
      if (!/\.(m?ts|tsx|m?js)$/.test(path) || /\.test\.|node_modules|dist/.test(path)) continue;
      const code = readFileSync(join(ROOT, rule.where, path), 'utf8');
      for (const name of importsOf(code)) if (breaks(rule, name)) wrong.push(`${path}: ${name}`);
      if (rule.noPlatform && /\b(document|window|process|Buffer|require)\s*[.(]/.test(code)) wrong.push(`${path}: dùng DOM hoặc Node`);
    }
    assert.deepEqual(wrong, []);
  });
}

test('bộ kiểm tra ranh giới bắt được vi phạm', () => {
  const [web, api] = [RULES.find((r) => r.where === 'apps/web/src')!, RULES.find((r) => r.where === 'apps/api')!];
  assert.deepEqual(importsOf(`import { SOLUTIONS } from 'lessons/solutions'; await import("../../content/banks/a.json");`).map((n) => breaks(web, n)), [true, true]);
  assert.deepEqual(['sim-core/node', 'lessons', 'scoring'].map((n) => breaks(api, n)), [true, true, false]);
});
