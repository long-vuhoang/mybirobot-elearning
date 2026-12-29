/** Danh sách slide chào học sinh mới. Hàm thuần: cùng học sinh và cùng lộ trình thì ra cùng các slide. */
import type { Chapter } from 'contracts';
import type { Voice } from '../lang/index.ts';
import { LEARNS, TEXT } from './text.ts';

export interface Clip { film: string; label?: string }
export interface Slide { id: string; title: string; line?: string; clips: Clip[]; source?: string; /** Số thứ tự chương, đếm từ 1. */ chapter?: number; /** Chữ trên nút đi tiếp, khi khác bình thường. */ next?: string }

const withLabels = (films: string[], labels: readonly string[]): Clip[] => films.map((film, i) => ({ film, label: labels[i] }));

/** chapters: các chương học sinh nhìn thấy. Bản phát hành ẩn bớt chương thì phần chào cũng không hứa chương đó. */
export function slidesFor(name: string, voice: Voice, chapters: readonly Pick<Chapter, 'id' | 'title' | 'about'>[], theme: 'dark' | 'light'): Slide[] {
  const { dance, run, biped, arms, build, playground } = TEXT;
  return [
    { id: 'chao', title: TEXT.hello(name), line: TEXT.helloLine(voice), clips: [{ film: 'bi-di-1' }] },
    { id: 'nhay-mua', title: dance.title, clips: withLabels(['nhay-mua', 'da-bong'], dance.clips), source: dance.source },
    { id: 'chay', title: run.title, line: run.line, clips: withLabels(['chay', 'dam-boc'], run.clips), source: run.source },
    { id: 'mybipedal', ...biped, clips: [{ film: 'bi-di-2' }, { film: 'bi-xoay' }] },
    { id: 'mybimanual', ...arms, clips: [{ film: 'tay-dat-hop' }, { film: 'tay-ngan-keo' }] },
    { id: 'hoi', title: TEXT.ask(voice), line: TEXT.askLine(voice), clips: [{ film: 'bi-ngang' }], next: TEXT.start },
    ...chapters.map(({ id, title, about }, i): Slide => ({ id, title, line: LEARNS[id] ?? about, chapter: i + 1, clips: [{ film: `${id}-${theme}` }] })),
    { id: 'lap-robot', title: build.title, line: build.line, clips: withLabels(['lap-vo', 'lap-mach', 'lap-bat'], build.clips) },
    { id: 'playground', title: playground.title, line: playground.line, clips: withLabels(['choi-chay', 'choi-bong', 'choi-patin'], playground.clips), next: TEXT.finish },
  ];
}
