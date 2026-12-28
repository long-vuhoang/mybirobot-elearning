/** Quay một phần của trang thành phim ngắn. Cần ffmpeg. Dùng cho hình động ở Trang chủ (demos.ts) và phim chào học sinh mới (welcome-films.ts). */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';

export interface Film { /** Phần trang được quay. */ area: string; /** Lấy trọn phần đó, thêm nền hai bên cho đủ khuôn 16:10. Không có thì cắt lấy phần giữa. */ whole?: boolean; /** Chừa lề quanh phần được quay, theo phần của chiều cao. */ margin?: number; /** Việc diễn ra trong lúc quay. */ act(page: Page): Promise<void>; file: string; width: number; fps: number }

/** Đuôi tệp quyết định dạng phim: gif hoặc mp4. Trả về số khung đã quay. */
export async function film(page: Page, { area, whole, margin = 0, act, file, width, fps }: Film): Promise<number> {
  const folder = mkdtempSync(join(tmpdir(), 'phim-'));
  await page.addStyleTag({ content: '* { outline: none !important; }' });
  const box = (await page.locator(area).first().boundingBox())!, cdp = await page.context().newCDPSession(page), shots: { at: number; file: string }[] = [];
  let filming = true;
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    if (!filming) return;
    const shot = join(folder, `${shots.length}.jpg`);
    writeFileSync(shot, Buffer.from(data, 'base64'));
    shots.push({ at: metadata.timestamp!, file: shot });
    void cdp.send('Page.screencastFrameAck', { sessionId });
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95 });
  await act(page);
  filming = false;
  await cdp.send('Page.stopScreencast');
  // Các khung cách nhau không đều, nên ghi kèm thời lượng của từng khung.
  const list = join(folder, 'khung.txt'), even = (n: number): number => Math.floor(n / 2) * 2;
  writeFileSync(list, `${shots.map((shot, i) => `file '${shot.file}'\nduration ${Math.max(0.02, (shots[i + 1]?.at ?? shot.at + 0.3) - shot.at).toFixed(3)}`).join('\n')}\nfile '${shots.at(-1)!.file}'\n`);
  // Khuôn 16:10, cùng tâm với phần được quay.
  const high = (whole ? Math.max : Math.min)(box.height, box.width / 1.6) * (1 + margin), wide = high * 1.6, crop = `crop=${even(wide)}:${even(high)}:${Math.round(box.x + (box.width - wide) / 2)}:${Math.round(box.y + (box.height - high) / 2)}`;
  const { status, stderr } = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, ...(file.endsWith('.gif')
    ? ['-vf', `${crop},fps=${fps},scale=${width}:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`]
    : ['-vf', `${crop},fps=${fps},scale=${width}:-2:flags=lanczos`, '-c:v', 'libx264', '-crf', '27', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart']), file], { encoding: 'utf8' });
  rmSync(folder, { recursive: true });
  if (status !== 0) throw new Error(`ffmpeg: ${stderr}`);
  return shots.length;
}
