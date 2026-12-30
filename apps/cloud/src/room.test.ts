import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Process, type RoomBox, RoomKeeper } from './room.ts';

function fakeBox() {
  const starts: Record<string, unknown>[] = [], commands: string[][] = [];
  let destroyed = 0, broken = false, exit!: (code: number) => void, die!: () => void;
  const dead = new Promise<void>((resolve) => { die = resolve; });
  const box: RoomBox = {
    images: { sandbox: 'hop-1' }, start: (options) => { starts.push(options); }, monitor: () => dead, destroy: async () => { destroyed++; die(); },
    exec: async (command): Promise<Process> => { if (broken) throw new Error('hộp không chạy'); commands.push(command); if (command[0] === 'true') return { stdin: null, stdout: null, exitCode: Promise.resolve(0) }; return { stdin: new WritableStream(), stdout: new ReadableStream(), exitCode: new Promise((resolve) => { exit = resolve; }) }; },
  };
  return { box, starts, commands, destroyed: () => destroyed, exit: (code: number) => exit(code), die: () => die(), breakBox: () => { broken = true; } };
}

test('hộp không có mạng, không có khóa nào, và chỉ dùng được một lần', async () => {
  const fake = fakeBox(), room = new RoomKeeper(fake.box);
  await room.run(new ReadableStream());
  const { enableInternet, ...rest } = fake.starts[0]!;
  assert.equal(enableInternet, false);
  assert.deepEqual(Object.keys(rest).sort(), ['entrypoint', 'image', 'instance'], 'không được truyền biến môi trường nào');
  await assert.rejects(room.run(new ReadableStream()), /đã dùng rồi/);
  assert.equal(fake.starts.length, 1);
});
test('chương trình tự dừng thì là exit, dù mã nào; cả máy sập thì là lost', async () => {
  for (const code of [0, 1, 137]) { const fake = fakeBox(), room = new RoomKeeper(fake.box); await room.run(new ReadableStream()); fake.exit(code); assert.equal(await room.ended(), 'exit'); }
  const fake = fakeBox(), room = new RoomKeeper(fake.box);
  await room.run(new ReadableStream());
  fake.die();
  assert.equal(await room.ended(), 'lost');
});
test('cả hộp sập mà vẫn báo mã thoát như chương trình tự dừng: phải là lost, không đổ cho em', async () => {
  const fake = fakeBox(), room = new RoomKeeper(fake.box);
  await room.run(new ReadableStream());
  fake.breakBox();
  fake.exit(137);
  assert.equal(await room.ended(), 'lost');
});
test('bỏ trước khi kịp mở thì không mở nữa; bỏ lúc đang chạy thì hủy', async () => {
  const early = fakeBox(), unused = new RoomKeeper(early.box);
  await unused.discard();
  await assert.rejects(unused.run(new ReadableStream()));
  assert.deepEqual([early.starts.length, early.destroyed()], [0, 0]);
  const fake = fakeBox(), room = new RoomKeeper(fake.box);
  await room.run(new ReadableStream());
  await room.discard();
  assert.equal(fake.destroyed(), 1);
});
