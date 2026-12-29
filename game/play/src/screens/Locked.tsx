/** Playground còn khóa: nói rõ còn bao nhiêu bài, và chỉ đường về học. */
import type { Me } from 'contracts';
import { Link } from 'wouter';
import { type Unlocking, useVoice } from '../../../../apps/web/src/data/index.ts';
import { TopBar } from '../../../../apps/web/src/shell/index.ts';
import { TEXT } from '../text.ts';

const WALK = new URL('../../pictures/walk.webp', import.meta.url).href;
export function Locked({ me, lock: { done, all } }: { me: Me; lock: Unlocking }) {
  const voice = useVoice();
  return (
    <>
      <TopBar me={me} />
      <main className="pg-locked scalable">
        <div className="pg-gate" aria-hidden="true"><b className="pg-walker" style={{ backgroundImage: `url(${WALK})` }} /><svg viewBox="0 0 24 24" width={64} height={64} aria-hidden="true"><path d="M7.500 11V8a4.500 4.500 0 0 1 9 0v3" fill="none" stroke="currentColor" strokeWidth={2.6} /><rect x="3.500" y="10.500" width="17" height="12" rx="3.500" fill="currentColor" /></svg></div>
        <h1>{TEXT.lockedTitle}</h1>
        <p>{TEXT.lockedNote(voice)}</p>
        <div className="pg-togo"><div role="progressbar" aria-label={TEXT.lockedBar} aria-valuenow={done} aria-valuemin={0} aria-valuemax={all}><i style={{ width: `${(done / all) * 100}%` }} /></div><span>{TEXT.lockedLeft(all - done)}</span></div>
        <Link href="/" className="button primary">{TEXT.goLearn}</Link>
      </main>
    </>
  );
}
