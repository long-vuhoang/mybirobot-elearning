import type { Lab3dLesson } from 'contracts';
import type { Lesson } from 'lessons';
import type { PoseFrame, Scene, Shape } from 'mybirobot-sdk';
import { useCallback, useEffect, useRef, useState } from 'react';
import { type Evidence, type Graded, gradeRun } from 'grading/lab3d';
import { addMessage, type Message } from './messages.ts';
import { openRobot, type RobotLink } from './robot.ts';

export type Play = NonNullable<Lesson['play']>;
export interface Program { /** Code gửi cho robot. */ code: string; /** Số khối, null với bài viết code. */ blocks: number | null; /** Cảnh để chạy: cảnh của bài, hoặc cảnh học sinh làm khó bằng thanh trượt. */ scene: Scene }
export type Engine = { status: 'loading'; share: number } | { status: 'ready' } | { status: 'failed' };
export type Work =
  | { status: 'idle' }
  | { status: 'running' }
  /** done bằng 0 là đang chạy lại trong cảnh gốc, vì lần vừa xem đã bị làm khó. */
  | { status: 'checking'; done: number; all: number; first: Evidence }
  | { status: 'done'; first: Evidence; graded: Graded };

export interface Screen { show(scene: Scene, shapes: Shape[]): void; push(frame: PoseFrame): void; clearTrail(): void }

/** Hai lần chạy cùng code phải ra cùng kết quả, trên trình duyệt cũng như máy chấm. */
const SEED = 0;
/** Tốc độ khi chạy thử thêm để chấm sao 2 và sao 3. */
const CHECK_SPEED = 20;
class Stopped extends Error {}

/** Nối SDK với màn: nạp robot, chạy chương trình, chấm sao. screen là khung 3D, null khi máy không có WebGL. start: đã tới lúc nạp robot chưa. */
export function useRobot(lesson: Lab3dLesson, { scene, checks }: Play, start: boolean, screen: { current: Screen | null }, onDone: (graded: Graded) => void) {
  const [engine, setEngine] = useState<Engine>({ status: 'loading', share: 0 }), [work, setWork] = useState<Work>({ status: 'idle' });
  const [messages, setMessages] = useState<Message[]>([]), [speed, setSpeed] = useState(2), [attempt, setAttempt] = useState(0);
  const link = useRef<RobotLink | null>(null);
  /** Lần chạy đang diễn ra. Bấm Dừng hoặc rời màn thì đánh dấu, các bước sau tự thôi. */
  const current = useRef<{ stopped: boolean; hidden: boolean } | null>(null);
  const say = useCallback((kind: Message['kind'], text: string) => { if (!current.current?.hidden) setMessages((before) => addMessage(before, kind, text)); }, []);

  useEffect(() => {
    if (!start) return;
    void attempt; // Bấm Thử lại thì mở lại từ đầu.
    let left = false;
    const robot = openRobot({
      onProgress: (share) => setEngine((now) => (now.status === 'loading' ? { status: 'loading', share } : now)),
      onPose: (frame) => { if (!current.current?.hidden) screen.current?.push(frame); },
      onWarning: ({ message }) => say('warning', message),
      onLog: (text) => say('log', text),
    });
    link.current = robot;
    (async () => {
      await robot.ready;
      const shapes = await robot.client.load(scene);
      if (left) return;
      screen.current?.show(scene, shapes);
      // Vị trí gửi kèm lúc dựng cảnh tới trước khi khung 3D có hình, nên xin lại một lần. Thiếu bước này thì các bộ phận robot dồn vào một chỗ.
      await robot.client.reset(SEED);
      if (left) return;
      setEngine({ status: 'ready' });
    })().catch(() => { if (!left) setEngine({ status: 'failed' }); });
    return () => { left = true; if (current.current) current.current.stopped = true; robot.release(); };
  }, [start, scene, screen, say, attempt]);

  useEffect(() => { if (engine.status === 'ready') void link.current?.client.setSpeed(speed).catch(() => undefined); }, [engine.status, speed]);

  const home = useCallback(async (where = scene) => { await link.current!.client.load(where); screen.current?.clearTrail(); }, [scene, screen]);

  const run = useCallback(async ({ code, blocks, scene: tried }: Program) => {
    const { client, programs } = link.current!, mine = { stopped: false, hidden: false };
    const once = async (where: Scene): Promise<Evidence> => {
      const report = await programs.run(code, SEED);
      if (mine.stopped) throw new Stopped();
      return { scene: where, code, blocks, report, recording: await client.getRecording() };
    };
    const rerun = async (where: Scene): Promise<Evidence> => {
      mine.hidden = true;
      await client.setSpeed(CHECK_SPEED);
      await client.load(where);
      if (mine.stopped) throw new Stopped();
      return once(where);
    };
    current.current = mine;
    setMessages([]);
    setWork({ status: 'running' });
    try {
      // Lần chấm trước có thể để lại cảnh khác, nên luôn dựng lại cảnh.
      await home(tried);
      // Bấm Dừng lúc đang dựng cảnh thì SDK chưa có chương trình nào để dừng, nên phải tự thôi ở đây.
      if (mine.stopped) throw new Stopped();
      const first = await once(tried);
      // Bài nộp không ghi giá trị thanh trượt, nên máy chấm chỉ biết cảnh gốc. Chấm ở đây cũng phải bằng cảnh gốc.
      if (tried !== scene) setWork({ status: 'checking', done: 0, all: 0, first });
      const graded = await gradeRun(lesson.stars, checks, tried === scene ? first : await rerun(scene), rerun, (done, all) => setWork({ status: 'checking', done, all, first }));
      setWork({ status: 'done', first, graded });
      onDone(graded);
    } catch (error) {
      if (!(error instanceof Stopped)) setEngine({ status: 'failed' });
      setWork({ status: 'idle' });
    } finally {
      if (mine.hidden) await client.setSpeed(speed).catch(() => undefined);
      if (current.current === mine) current.current = null;
      if (mine.stopped) await home().catch(() => undefined);
    }
  }, [lesson, scene, checks, speed, home, onDone]);

  /** Đang chạy thì dừng, robot về chỗ cũ khi dừng xong. Đang nghỉ thì về chỗ cũ ngay. */
  const reset = useCallback(() => {
    if (current.current) { current.current.stopped = true; link.current?.programs.stop(); return; }
    setWork({ status: 'idle' });
    setMessages([]);
    void home().catch(() => setEngine({ status: 'failed' }));
  }, [home]);
  const retry = useCallback(() => { setEngine({ status: 'loading', share: 0 }); setAttempt((n) => n + 1); }, []);

  return { engine, work, messages, speed, setSpeed, run, reset, retry };
}
