/** Chủ đề của từng bài, cho hàng thẻ lọc ở Trang chủ. Bài ôn chương gom nhiều chủ đề nên không gắn thẻ. topics.test.ts báo khi có bài mới chưa gắn. */
export const TOPICS = ['rl', 'code', 'force', 'balance', 'control', 'body'] as const;
export type Topic = (typeof TOPICS)[number];

export const TOPICS_OF: Record<string, readonly Topic[]> = {
  'lop5.c1.b1': ['body'], 'lop5.c1.b2': ['body'], 'lop5.c1.b3': ['code'], 'lop5.c1.b4': ['code'],
  'lop5.c2.b1': ['force'], 'lop5.c2.b2': ['force'], 'lop5.c2.b3': ['balance'], 'lop5.c2.b4': ['balance'],
  'lop5.c3.b1': ['force'], 'lop5.c3.b2': ['force'], 'lop5.c3.b3': ['code'], 'lop5.c3.b4': ['code'],
  'lop5.c4.b1': ['code'], 'lop5.c4.b2': ['code'], 'lop5.c4.b3': ['code'], 'lop5.c4.b4': ['code', 'control'],
  'lop5.c5.b1': ['rl'], 'lop5.c5.b2': ['rl'], 'lop5.c5.b3': ['rl', 'balance'], 'lop5.c5.b4': ['rl', 'balance'],
  'thcs.c1.b1': ['body'], 'thcs.c1.b2': ['body'], 'thcs.c1.b3': ['body', 'code'], 'thcs.c1.b4': ['body', 'code'],
  'thcs.c2.b1': ['force'], 'thcs.c2.b2': ['force'], 'thcs.c2.b3': ['force'], 'thcs.c2.b4': ['force'], 'thcs.c2.b5': ['force', 'code'],
  'thcs.c3.b1': ['control'], 'thcs.c3.b2': ['control'], 'thcs.c3.b3': ['control', 'code'], 'thcs.c3.b4': ['control', 'code'],
  'thcs.c4.b1': ['balance'], 'thcs.c4.b2': ['balance'], 'thcs.c4.b3': ['balance', 'control'],
  'thcs.c5.b1': ['rl'], 'thcs.c5.b2': ['rl', 'balance'], 'thcs.c5.b3': ['rl', 'balance'], 'thcs.c5.b4': ['rl', 'balance'],
  'thpt.c1.b1': ['force'], 'thpt.c1.b2': ['force'], 'thpt.c1.b3': ['code'],
  'thpt.c2.b1': ['control'], 'thpt.c2.b2': ['control', 'code'], 'thpt.c2.b3': ['control', 'code'],
  'thpt.c3.b1': ['rl'], 'thpt.c3.b2': ['rl'], 'thpt.c3.b3': ['rl', 'code'], 'thpt.c3.b4': ['rl'],
  'thpt.c4.b1': ['rl'], 'thpt.c4.b2': ['rl'], 'thpt.c4.b3': ['rl', 'code'], 'thpt.c4.b4': ['rl', 'code', 'balance'], 'thpt.c4.b5': ['rl'], 'thpt.c4.b6': ['rl'],
  'thpt.c5.b1': ['rl'], 'thpt.c5.b2': ['rl'], 'thpt.c5.b3': ['rl', 'code'],
};
export const topicsOf = (lessonId: string): readonly Topic[] => TOPICS_OF[lessonId] ?? [];
/** Những chủ đề có bài trong các bài này, theo thứ tự hiện trên màn. */
export const topicsIn = (lessonIds: readonly string[]): Topic[] => TOPICS.filter((topic) => lessonIds.some((id) => topicsOf(id).includes(topic)));
