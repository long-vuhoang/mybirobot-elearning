/** Các bước dùng chung cho kiểm thử phòng 3D. */
import type { Page } from 'playwright-core';
import { before, button, type withStage } from './helpers.ts';

type Stage = ReturnType<typeof withStage>;
export function robotLab(stage: Stage['stage'], open: Stage['open']) {
  /** Máy kiểm thử vẽ 3D bằng CPU nên rất chậm. Chỉ bài nào thử khung 3D mới để vẽ, các bài khác chạy như máy không có WebGL. */
  const openLab = async (id: string, draws = false, options = {}, theme: 'dark' | 'light' = 'dark'): Promise<Page> => {
    const page = await open('/lo-trinh', ({ lop5: 'minhan.5a', thcs: 'hamy.8a', thpt: 'quanghuy.11b' } as const)[id.split('.')[0] as 'thpt'], theme, options, before(id, 0));
    page.setDefaultTimeout(30_000);
    if (!draws) await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
    await page.goto(`${stage().origin}/hoc/${id}`);
    await ready(page);
    return page;
  };
  /** Nút Làm lại mở khi robot đã sẵn sàng. Nút Chạy còn chờ có chương trình. */
  const ready = async (page: Page): Promise<void> => { await page.waitForFunction(() => { const reset = document.querySelector<HTMLButtonElement>('.bot-controls .quiet'); return reset && !reset.disabled; }); await page.locator('.cm-content, .blocklyFlyout').first().waitFor(); };
  const editor = (page: Page) => page.getByRole('textbox', { name: 'Code điều khiển robot' });
  const write = async (page: Page, code: string): Promise<void> => { await editor(page).fill(code); };
  const run = async (page: Page, speed = '4×'): Promise<void> => { await button(page, speed).click(); await button(page, 'Chạy').click(); await button(page, 'Dừng').waitFor(); await button(page, 'Chạy').waitFor(); };
  const foot = (page: Page): Promise<string> => page.locator('.bot-foot').innerText();
  return { openLab, ready, editor, write, run, foot };
}
