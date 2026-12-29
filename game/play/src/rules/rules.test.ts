/** Bốn luật chơi, chạy với mô phỏng thật. Người chơi giả nhìn đường rồi bẻ lái, có độ trễ như người. */
import assert from 'node:assert/strict';
import { before, describe, test } from 'node:test';
import type { Engine } from 'game-sim';
import { openEngine } from 'game-sim/node';
import { BALL_RADIUS, type Call, type GameId, GATES, GOAL_METERS, type Match, openMatch, type Pace, rangeOf, roughAt, type Skate, STONES, TERRAIN_METERS, TRIES, tune, type Tuned } from './index.ts';
import { isDown, putDown } from './match.ts';
import { Throttle } from './throttle.ts';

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

describe('luật bảy trò', () => {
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
    for (let i = 0; i < 600 && calls.at(-1)?.call !== 'done'; i++) { if (i > 20) match.move({ act: 'jump', power: powers[calls.filter((one) => one.call === 'try').length]! }); calls.push(...await match.tick()); }
    const tries = calls.filter((one) => one.call === 'try').map((one) => (one as { value: number }).value);
    assert.equal(tries.length, TRIES);
    assert.deepEqual(calls.map((one) => one.call), ['land', 'try', 'land', 'try', 'land', 'try', 'done'], 'mỗi cú nhảy đúng một lần tiếp đất, báo trước kết quả');
    assert.equal(done(calls).value, Math.max(...tries));
    assert.ok(tries.every((value) => value > 4 && value < 20) && tries[0]! < tries[1]!, String(tries));
    match.player.dispose();
  });
  test('nhảy qua khe: khe hẹp thì qua, khe quá rộng thì ngã và lượt đó tính 0, đổi khe không mất lượt đã chơi', async () => {
    const match = await open('gap') as Tuned, calls: Call[] = [];
    assert.deepEqual(await play(match, () => undefined, 2), [], 'chưa bấm thì đứng chờ');
    for (const cm of [20, 50, 30]) { await tune(engine, 'gap', match, cm); match.move({ act: 'leap' }); for (let i = 0; i < 300 && calls.filter((one) => one.call === 'try').length < [20, 50, 30].indexOf(cm) + 1; i++) calls.push(...await match.tick()); }
    assert.equal(calls[0]!.call, 'land', 'qua khe rồi chạm đất thì báo');
    assert.deepEqual(calls.filter((one) => one.call !== 'land'), [{ call: 'try', value: 20, fell: false }, { call: 'try', value: 0, fell: true }, { call: 'try', value: 30, fell: false }, { call: 'done', value: 30, why: 'finish' }]);
    match.reset();
    match.move({ act: 'leap' });
    assert.deepEqual((await play(match, () => undefined, 4)).map((one) => one.call).filter((one) => one !== 'land'), ['try'], 'chơi lại thì đếm lượt từ đầu');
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
  test('leo dốc: dốc thoai thoải thì lên, không đạp ga thì hết giờ, dốc nhất thì không lên nổi; kết quả là dốc cao nhất lên được', async () => {
    const match = await open('slope') as Tuned, { most, safe } = rangeOf('slope'), calls: Call[] = [];
    assert.deepEqual(await play(match, () => undefined, 2), [], 'đang chọn độ dốc thì đứng chờ');
    for (const [degrees, top] of [[safe - 2, 0.5], [safe, 0], [most, 0.5]] as const) {
      const before = calls.length;
      await tune(engine, 'slope', match, degrees);
      match.move({ act: 'leap' });
      for (let i = 0; i < 1000 && calls.length === before; i++) { match.move({ act: 'gas', on: match.live.speed < top }); calls.push(...await match.tick()); }
    }
    assert.deepEqual(calls.map((one) => (one.call === 'try' ? one.value : one.call)), [safe - 2, 0, 0, 'done']);
    assert.deepEqual([(calls[1] as { fell: boolean }).fell, done(calls).value], [false, safe - 2]);
    match.player.dispose();
  });
  test('vượt địa hình: càng xa càng gồ ghề; đi khéo thì được xa, ngã hay ra ngoài vẫn tính quãng đã đi, đứng yên thì không có gì', async () => {
    const match = await open('terrain'), steer = driver(match, straight), run = async (top: number): Promise<Extract<Call, { call: 'done' }>> => { match.reset(); return done(await play(match, () => { steer(); match.move({ act: 'gas', on: match.live.speed < top }); }, 70)); };
    const far = await run(0.42);
    assert.ok(far.value! > 4 && far.value! <= TERRAIN_METERS, JSON.stringify(far));
    assert.ok(STONES.every(({ center: [x, , z], half }) => z + half[2] <= roughAt(x) + 1e-9 && z + half[2] >= 0), 'viên nào cũng nằm trong mức gồ ghề của chỗ đó');
    match.reset();
    assert.deepEqual(done(await play(match, () => undefined, 70)), { call: 'done', value: null, why: 'late' });
    match.reset();
    const out = done(await play(match, () => { match.move({ act: 'gas', on: match.live.speed < 0.3 }); match.move({ act: 'steer', turn: 1 }); }));
    assert.ok(out.why === 'out' && out.value! > 0.1 && out.value! < 4, JSON.stringify(out));
    match.player.dispose();
  });
  test('sân bóng: vòng ra ngoài bóng rồi đẩy thì vào khung, không lái thì chạy nhanh hay chậm cũng không vào, đứng yên thì hết giờ; chơi lại thì bóng về chỗ cũ', async () => {
    const match = await open('ball'), place = match.player.world.ball!, ends: Extract<Call, { call: 'done' }>[] = [];
    // Vài tốc độ khác nhau, vì bóng nảy ra sao là tùy chân nào chạm trước. Phần lớn phải vào.
    for (const top of [0.24, 0.27, 0.3, 0.33, 0.36]) {
      match.reset();
      // Nhắm chỗ nằm phía ngoài bóng, trên đường nối bóng với khung thành.
      const steer = driver(match, (x) => { const [bx, by] = match.player.world.ball!, dx = GOAL_METERS + 0.3 - bx, long = Math.hypot(dx, by), back = Math.max(0, Math.min(0.45, bx - x - 0.12)); return [Math.max(x + 0.15, bx - (dx / long) * back), by + (by / long) * (back + 0.06)]; });
      ends.push(done(await play(match, () => { steer(); match.move({ act: 'gas', on: match.live.speed < top }); })));
      if (ends.at(-1)!.why === 'finish') assert.ok(match.player.world.ball![0] - BALL_RADIUS >= GOAL_METERS);
    }
    const goals = ends.filter(({ why }) => why === 'finish');
    assert.ok(goals.length >= 3 && goals.every(({ value }) => value! > 4 && value! < 12), JSON.stringify(ends));
    match.reset();
    assert.deepEqual(match.player.world.ball, place);
    for (const top of [0.2, 0.35, 0.5, 0.65, 1]) { match.reset(); const lazy = done(await play(match, () => match.move({ act: 'gas', on: match.live.speed < top }))); assert.equal(lazy.value, null, `không lái mà vẫn ghi bàn ở mức ${top}`); }
    match.reset();
    assert.deepEqual(done(await play(match, () => undefined, 70)), { call: 'done', value: null, why: 'late' });
    match.player.dispose();
  });
});

describe('cần gạt', () => {
  const PUSHES: [name: string, ahead: number, side: number, turn: number][] = [['tiến hết cỡ', 1, 0, 0], ['tiến và rẽ', 1, 0, 1], ['tiến, ngang và rẽ', 1, -1, 1], ['lùi hết cỡ', -1, 0, 0], ['lùi, ngang và rẽ', -1, 1, -1], ['đi ngang trái', 0, 1, 0], ['đi ngang phải', 0, -1, 0], ['quay tại chỗ', 0, 0, 1]];
  test('đẩy hết cỡ kiểu nào robot cũng không ngã, và đi đúng hướng đã đẩy', async () => {
    const { player } = await open('race'), { world } = player;
    for (const [name, ahead, side, turn] of PUSHES) {
      putDown(player, 'feet');
      const lever = new Throttle();
      lever.move({ act: 'walk', ahead, side });
      lever.move({ act: 'steer', turn });
      let turned = 0, last = world.yaw;
      for (let i = 0; i < 250; i++) { await player.step(lever.command(false)); assert.equal(isDown(player), false, `${name}: ngã ở bước ${i}`); let by = world.yaw - last; if (by > Math.PI) by -= 2 * Math.PI; if (by < -Math.PI) by += 2 * Math.PI; turned += by; last = world.yaw; }
      const [x, y] = world.position;
      if (!turn) assert.ok((!ahead || x * ahead > 1.5) && (!side || y * side > 1), `${name}: tới ${x.toFixed(2)}, ${y.toFixed(2)}`);
      if (turn) assert.ok(turned * turn > 2.2, `${name}: quay được ${turned.toFixed(2)} rad`);
      // Thả tay ra thì dừng lại, không ngã.
      lever.move({ act: 'walk', ahead: 0, side: 0 });
      lever.move({ act: 'steer', turn: 0 });
      for (let i = 0; i < 100; i++) await player.step(lever.command(false));
      assert.equal(isDown(player), false, `${name}: ngã lúc thả tay`);
      assert.deepEqual(lever.command(false), [0, 0, 0]);
    }
  });
  test('đang gạt cần mà giữ nút chạy thì nhanh dần quá mức của cần; đang lùi mà bấm chạy thì dừng rồi mới tiến', () => {
    const lever = new Throttle(), after = (seconds: number): number => { let speed = 0; for (let i = 0; i < seconds * 50; i++) [speed] = lever.command(false); return speed; };
    lever.move({ act: 'walk', ahead: 1, side: 0 });
    assert.equal(after(4), 1.4);
    lever.move({ act: 'gas', on: true });
    assert.ok(after(1) > 1.7);
    lever.move({ act: 'gas', on: false });
    lever.move({ act: 'walk', ahead: -1, side: 0 });
    assert.equal(after(5), -0.6);
    lever.move({ act: 'gas', on: true });
    assert.ok(after(0.4) <= 0 && after(2) > 0.3);
  });
});
