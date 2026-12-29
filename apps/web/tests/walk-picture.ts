/** Chụp robot bước đi thành một dải hình, cho màn chuyển từ lắp ráp sang trang trí. Lấy từ mô hình và động tác mẫu trong web/scene3d.
 *  Chạy lại khi mô hình hay động tác đổi: node apps/web/tests/walk-picture.ts. Ra game/play/pictures/walk.webp, các hình xếp ngang. */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { CHROME } from './helpers.ts';

/** Phải khớp với .pg-walker trong game/play/src/play.css. */
const FRAMES = 24, SIZE = 176;
const ROOT = join(import.meta.dirname, '..'), OUT = join(ROOT, '../../game/play/pictures/walk.webp');
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 0 } });
await server.listen();
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage();
await page.goto(server.resolvedUrls!.local[0]!);
const { strip, seconds } = await page.evaluate(async ({ frames, size, benchFile, threeFile }) => {
  const { Bench } = await import(benchFile), three = await import(threeFile), bench = await Bench.build('biped'), { model } = bench, foot = model.meshes.findIndex(({ part }: { part: string }) => part === 'left_ankle') * 7;
  // Tìm một chu kỳ bước: dời đoạn giữa của động tác đi bao nhiêu khung thì trùng với chính nó nhất.
  const from = 50, at = (index: number, k: number): number => { const low = Math.floor(index), part = index - low; return model.frames[low]![foot + k]! * (1 - part) + model.frames[low + 1]![foot + k]! * part; };
  let period = 0, least = Infinity;
  for (let step = 18; step <= 48; step += 0.25) { let off = 0; for (let i = 0; i < 22; i++) for (const k of [2, 4, 5]) off += (at(from + i, k) - at(from + i + step, k)) ** 2; if (off < least * 0.98) { least = off; period = step; } }
  const renderer = new three.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), scene = new three.Scene(), sun = new three.DirectionalLight('white', 2.5), camera = new three.OrthographicCamera(-0.31, 0.31, 0.31, -0.31, 0.01, 6), paper = document.createElement('canvas'), pen = paper.getContext('2d')!;
  renderer.setSize(size * 2, size * 2);
  sun.position.set(1.6, -2.4, 3);
  scene.add(new three.HemisphereLight('white', 'slategray', 2), sun, bench.root);
  camera.up.set(0, 0, 1);
  // Nhìn từ bên phải robot, chếch ra trước một chút, nên robot đi sang phải màn hình.
  camera.position.set(0.75, -1.8, 0.62);
  camera.lookAt(0, 0, 0.255);
  paper.width = frames * size;
  paper.height = size;
  for (let i = 0; i < frames; i++) { const now = from + (period * i) / frames; bench.pose(Math.floor(now), now % 1); renderer.render(scene, camera); pen.drawImage(renderer.domElement, i * size, 0, size, size); }
  return { strip: paper.toDataURL('image/webp', 0.86), seconds: period / model.hz };
}, { frames: FRAMES, size: SIZE, benchFile: '/src/scene3d/bench.ts', threeFile: '/@id/three' });
writeFileSync(OUT, Buffer.from(strip.split(',')[1]!, 'base64'));
console.log(`${FRAMES} hình, một chu kỳ bước ${seconds.toFixed(2)} giây, ${Math.round((strip.length * 3) / 4 / 1024)} KB`);
await browser.close();
await server.close();
process.exit(0);
