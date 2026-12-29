import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MIX, SOUNDS, yields } from './sounds.ts';

test('tiếng nào cũng có chỗ trong bàn trộn', () => assert.deepEqual(Object.keys(MIX).filter((name) => name !== 'applause').sort(), Object.keys(SOUNDS).sort()));
test('tiếng vừa hiện trên màn được nhường loa, tiếng bấm thì không bao giờ át tiếng ăn mừng', () => {
  assert.ok(yields('chime', 'finish') && yields('finish', 'unlock') && yields('pass', 'applause') && yields('domino', 'finish'));
  assert.ok(!yields('applause', 'tap') && !yields('finish', 'domino') && !yields('applause', 'chime'));
  assert.ok(!yields('domino', 'domino') && !yields('chime', 'chime'), 'cùng một tiếng kêu dồn thì không nhường nhau');
  assert.ok(!yields('rise', 'applause'), 'nhạc bài ôn và tiếng vỗ tay của nó đi thành đôi');
});
