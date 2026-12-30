/** Chạy các bài thử của máy chấm ngay trong container máy chấm, để hộp chạy code là hộp thật của Cloudflare chứ không phải Docker. Chỉ có trong ảnh thử: node apps/cloud/build.ts --tests */
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { openHub } from './hub.ts';

const hub = await openHub(Number(process.env.HUB_PORT)), files = ['lab3d.test.ts', 'grade.test.ts'].map((name) => join(import.meta.dirname, name));
// Có người trông coi gọi vào rồi mới bắt đầu.
while (!hub.woken().count) await new Promise((resolve) => setTimeout(resolve, 100));
const child = spawn(process.execPath, ['--test', ...files], { env: { ...process.env, SANDBOX_HUB: hub.path }, stdio: ['ignore', 'inherit', 'inherit'] });
child.once('close', (code) => { process.stdout.write(`KET QUA: ${code}\n`); });
