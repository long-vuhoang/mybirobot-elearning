/** Lệnh kiểm thử duy nhất: npm test. Ghi kết quả thật vào test-results/. */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus, platform, release } from 'node:os';

const OUT = 'test-results';
const versionOf = (name) => JSON.parse(readFileSync(`node_modules/${name}/package.json`, 'utf8')).version;
const run = (command, args) => {
  const { status, stdout, stderr } = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 1e8, shell: process.platform === 'win32' });
  return { exitCode: status ?? 1, output: `${stdout ?? ''}${stderr ?? ''}` };
};
const chromePath = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => p && existsSync(p));

const steps = [
  ['Kiểm tra kiểu', 'npx', ['tsc', '--noEmit']],
  ['Build web mẫu', 'npm', ['run', '-s', 'build']],
  ['Kiểm thử', process.execPath, ['--test', '--test-reporter=tap', 'tests/unit.test.ts', 'tests/session.test.ts', 'tests/lessons.test.ts', 'tests/docs.test.ts', 'tests/browser.test.ts']],
].map(([name, command, args]) => {
  console.log(`▶ ${name}`);
  return { name, command: [command === process.execPath ? 'node' : command, ...args].join(' '), ...run(command, args) };
});

const tap = steps.at(-1).output;
const tests = [...tap.matchAll(/^(not ok|ok) \d+ - (.*?)( # SKIP.*)?$/gm)].map(([, result, name, skipped]) => ({ name, result: skipped ? 'skip' : result === 'ok' ? 'pass' : 'fail', ...(skipped ? { reason: skipped.replace(' # SKIP ', '') } : {}) }));
const count = (result) => tests.filter((t) => t.result === result).length;
const exitCode = steps.some((s) => s.exitCode !== 0) || tests.length === 0 ? 1 : 0;
const report = {
  ranAt: new Date().toISOString(), exitCode,
  environment: {
    node: process.version, os: `${platform()} ${release()}`, cpu: cpus()[0]?.model, browser: chromePath ? run(chromePath, ['--version']).output.trim().split('\n').at(-1) : 'không tìm thấy',
    mujoco: versionOf('@mujoco/mujoco'), onnxruntimeWeb: versionOf('onnxruntime-web'), blockly: versionOf('blockly'), three: versionOf('three'), vite: versionOf('vite'),
  },
  totals: { pass: count('pass'), fail: count('fail'), skip: count('skip') },
  steps: steps.map(({ name, command, exitCode: code }) => ({ name, command, exitCode: code })), tests,
};
mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/results.json`, `${JSON.stringify(report, null, 2)}\n`);
writeFileSync(`${OUT}/full.log`, steps.map((s) => `### ${s.name}: ${s.command}\n### exit code ${s.exitCode}\n${s.output}`).join('\n'));

for (const step of steps.slice(0, -1)) if (step.exitCode !== 0) console.log(step.output);
for (const test of tests) if (test.result !== 'pass') console.log(`${test.result === 'fail' ? '✗' : '–'} ${test.name}${test.reason ? ` (${test.reason})` : ''}`);
console.log(`Đạt ${report.totals.pass}, hỏng ${report.totals.fail}, bỏ qua ${report.totals.skip}. Exit code ${exitCode}. Chi tiết: ${OUT}/results.json và full.log`);
process.exit(exitCode);
