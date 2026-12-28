/** Chụp hình nhỏ của từng món phụ kiện từ chính mô hình 3D, cho bảng chọn ở màn Robot của em.
 *  Chạy lại khi thêm hoặc sửa món trong web/scene3d/dress.ts: node apps/web/tests/wear-pictures.ts */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const ROOT = join(import.meta.dirname, '..'), OUT = join(ROOT, 'src/screens/robot/wear'), SIZE = 144;
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 0 } });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? chromium.executablePath(), args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage();
await page.goto(server.resolvedUrls!.local[0]!);
const pictures = await page.evaluate(async ({ size, dressFile, threeFile }) => {
  const { dress, WARDROBE } = await import(dressFile);
  const three = await import(threeFile), renderer = new three.WebGLRenderer({ alpha: true, antialias: true }), camera = new three.PerspectiveCamera(30, 1, 0.1, 20), out: [string, string][] = [];
  renderer.setSize(size, size);
  camera.up.set(0, 0, 1);
  for (const [slot, kinds] of Object.entries(WARDROBE as Record<string, string[]>)) for (const kind of kinds) {
    const scene = new three.Scene(), { body } = dress(slot, kind), sun = new three.DirectionalLight('white', 2.2);
    sun.position.set(3, -2, 4);
    scene.add(new three.HemisphereLight('white', 'slategray', 2.2), sun, body);
    const box = new three.Box3().setFromObject(body), middle = box.getCenter(new three.Vector3());
    camera.position.copy(middle).add(new three.Vector3(1, -0.45, 0.25).setLength(box.getSize(new three.Vector3()).length() * 1.75));
    camera.lookAt(middle);
    renderer.render(scene, camera);
    out.push([`${slot}-${kind}`, renderer.domElement.toDataURL('image/webp', 0.9)]);
  }
  return out;
}, { size: SIZE, dressFile: '/src/scene3d/dress.ts', threeFile: '/@id/three' });
mkdirSync(OUT, { recursive: true });
for (const [name, data] of pictures) writeFileSync(join(OUT, `${name}.webp`), Buffer.from(data.split(',')[1]!, 'base64'));
console.log(`${pictures.length} món`);
await browser.close();
await server.close();
process.exit(0);
