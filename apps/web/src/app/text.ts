import { COMMON, type Voice } from '../lang/index.ts';

export const TEXT = {
  ...COMMON,
  backHome: 'Về Trang chủ',
  invite: { title: (v: Voice) => `${v.You} học xong hết rồi!`, ask: (v: Voice) => `Playground vừa mở. ${v.You} có muốn vào chơi với robot không?`, yes: 'Vào chơi luôn', later: 'Để sau' },
} as const;
