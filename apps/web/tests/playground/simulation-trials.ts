/** Chạy hết các bài đo trong trình duyệt, mỗi bài một lượt. */
import { runTrial, type Score, seeded, TRIALS } from 'game-sim';
import { openEngine } from 'game-sim/browser';

export interface Measured { /** Từ lúc mở Worker tới lúc robot sẵn sàng. */ readyMs: number; trials: { name: string; score: Score; /** Thời gian máy cho mỗi giây mô phỏng. */ msPerSecond: number }[] }
async function measure(): Promise<Measured> {
  const engine = await openEngine(), trials: Measured['trials'] = [];
  (await engine.play('hop')).dispose();
  const readyMs = performance.now();
  for (const trial of TRIALS) {
    const player = await engine.play(trial.skill, trial.scene), start = performance.now(), score = await runTrial(player, trial, seeded(1));
    trials.push({ name: trial.name, score, msPerSecond: (performance.now() - start) / trial.seconds });
    player.dispose();
  }
  return { readyMs, trials };
}
measure().then((measured) => self.postMessage(measured), (error: unknown) => self.postMessage(String(error)));
