/** Bốn luật chơi, chạy với mô phỏng thật. Người chơi giả nhìn đường rồi bẻ lái, có độ trễ như người. */
import assert from 'node:assert/strict';
import { before, describe, test } from 'node:test';
import type { Engine } from 'game-sim';
import { openEngine } from 'game-sim/node';
import { type Call, type Gap, type GameId, GATES, type Match, openMatch, type Pace, type Skate, TRIES, widenGap } from './index.ts';

let engine: Engine;
before(async () => { engine = await openEngine(); });
/** Chạy tới khi trọng tài gọi done. hand được gọi trước mỗi 20 ms. */
async function play(match: Match, hand: (at: number) => void, seconds = 60): Promise<Call[]> {
  const calls: Call[] = [];
  for (let i = 0; i < seconds * 50 && calls.at(-1)?.call !== 'done'; i++) { hand(i * 0.02); calls.push(...await match.tick()); }
  return calls;
}
/** Bẻ lái về phía điểm nhìn, chậm tay hai phần mười giây. */
function driver(match: Match, aim: (x: number) => readonly [number, number]): () => void {
  const wanted: number[] = [];
  return () => { const { position: [x, y], yaw } = match.player.world, [ax, ay] = aim(x), off = Math.atan2(ay - y, Math.max(0.3, ax - x)) - yaw; wanted.push(Math.abs(off) < 0.1 ? 0 : Math.sign(off)); match.move({ act: 'steer', turn: wanted.at(-11) ?? 0 }); };
}
const done = (calls: Call[]): Extract<Call, { call: 'done' }> => { const last = calls.at(-1); assert.equal(last?.call, 'done'); return last as Extract<Call, { call: 'done' }>; };
const straight = (x: number): readonly [number, number] => [x + 1.2, 0];
const open = async (id: GameId): Promise<Match> => openMatch(engine, id);

describe('luật bốn trò', () => {
  test('thi chạy: giữ vừa phải thì về đích, giữ hoài thì ngã, không bẻ lái thì ra ngoài đường hoặc lệch hẳn, đứng yên thì không xong', async () => {
    const match = await open('race'), steer = driver(match, straight);
    const calm = done(await play(match, () => { steer(); match.move({ act: 'gas', on: match.live.speed < 0.55 }); }));
    assert.ok(calm.why === 'finish' && calm.value! > 6 && calm.value! < 11, JSON.stringify(calm));
    match.reset();
    assert.deepEqual(done(await play(match, () => { steer(); match.move({ act: 'gas', on: true }); })), { call: 'done', value: null, why: 'fell' });
    match.reset();
    assert.deepEqual(done(await play(match, () => { match.move({ act: 'gas', on: match.live.speed < 0.4 }); match.move({ act: 'steer', turn: 1 }); })), { call: 'done', value: null, why: 'out' });
    match.reset();
    assert.deepEqual(await play(match, () => undefined, 5), []);
    assert.ok(Math.abs(match.player.world.position[0]) < 0.3 && match.player.world.upright > 0.95, 'chưa bấm gì thì đứng tại chỗ');
    match.player.dispose();
  });
  test('nhảy cao: ba lượt, lực mạnh hơn thì cao hơn, lấy lượt cao nhất, bấm liên tục không thêm lượt', async () => {
    const match = await open('hop'), powers = [0.1, 0.5, 0.3], calls: Call[] = [];
    for (let i = 0; i < 600 && calls.at(-1)?.call !== 'done'; i++) { if (i > 20) match.move({ act: 'jump', power: powers[calls.length]! }); calls.push(...await match.tick()); }
    const tries = calls.filter((one) => one.call === 'try').map((one) => (one as { value: number }).value);
    assert.equal(tries.length, TRIES);
    assert.equal(done(calls).value, Math.max(...tries));
    assert.ok(tries.every((value) => value > 4 && value < 20) && tries[0]! < tries[1]!, String(tries));
    match.player.dispose();
  });
  test('nhảy qua khe: khe hẹp thì qua, khe quá rộng thì ngã và lượt đó tính 0, đổi khe không mất lượt đã chơi', async () => {
    const match = await open('gap') as Gap, calls: Call[] = [];
    assert.deepEqual(await play(match, () => undefined, 2), [], 'chưa bấm thì đứng chờ');
    for (const cm of [20, 50, 30]) { await widenGap(engine, match, cm); match.move({ act: 'leap' }); for (let i = 0; i < 300 && calls.filter((one) => one.call === 'try').length < [20, 50, 30].indexOf(cm) + 1; i++) calls.push(...await match.tick()); }
    assert.deepEqual(calls, [{ call: 'try', value: 20, fell: false }, { call: 'try', value: 0, fell: true }, { call: 'try', value: 30, fell: false }, { call: 'done', value: 30, why: 'finish' }]);
    match.reset();
    match.move({ act: 'leap' });
    assert.deepEqual((await play(match, () => undefined, 4)).map((one) => one.call), ['try'], 'chơi lại thì đếm lượt từ đầu');
    match.player.dispose();
  });
  for (const [pace, least] of [['calm', 5], ['fast', 4]] as [Pace, number][]) test(`trượt patin mức ${pace}: người chậm tay hai phần mười giây vẫn qua được ít nhất ${least} cổng`, async () => {
    const match = await open('skate') as Skate;
    match.pace = pace;
    const calls = await play(match, driver(match, (x) => GATES.find(([at]) => at > x) ?? [x + 1.5, 0])), gates = calls.filter((one) => one.call === 'gate') as { nth: number; hit: boolean }[], misses = gates.filter(({ hit }) => !hit).length, { value, why } = done(calls);
    assert.deepEqual([gates.map(({ nth }) => nth), why], [[0, 1, 2, 3, 4], 'finish']);
    assert.ok(5 - misses >= least, `trượt ${misses} cổng`);
    assert.ok(value! > 12 && value! < 26, String(value));
    match.player.dispose();
  });
  test('trượt patin mà không lái: qua đích vẫn bị cộng giây cho từng cổng trượt', async () => {
    const match = await open('skate'), calls = await play(match, () => undefined), misses = calls.filter((one) => one.call === 'gate' && !one.hit).length, { value } = done(calls);
    assert.ok(misses >= 2, String(misses));
    assert.ok(Math.abs(value! - match.live.time - 2 * misses) < 1e-9);
    match.player.dispose();
  });
});
