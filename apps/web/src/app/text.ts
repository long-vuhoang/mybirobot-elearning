import { COMMON, type Voice } from '../lang/index.ts';

export const TEXT = {
  ...COMMON,
  backHome: 'Về Trang chủ',
  gate: { title: (v: Voice) => `Robot đang ra đón ${v.you}`, note: 'Chờ một chút nhé' },
  invite: { title: (v: Voice) => `${v.You} học xong hết rồi!`, ask: (v: Voice) => `Playground vừa mở. ${v.You} có muốn vào chơi với robot không?`, yes: 'Vào chơi luôn', later: 'Để sau' },
} as const;
