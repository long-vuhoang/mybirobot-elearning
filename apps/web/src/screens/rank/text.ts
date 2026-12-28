import { COMMON, type Voice } from '../../lang/index.ts';

export const TEXT = {
  ...COMMON,
  title: (className: string) => `Xếp hạng lớp ${className}`,
  note: 'Tính theo XP của tuần này. Thứ Hai bắt đầu lại từ 0.',
  noXp: (v: Voice) => `${v.You} chưa có XP tuần này. Học một bài mới là có hạng.`,
  rank: 'Hạng ',
  noRank: 'Chưa có hạng',
  list: 'Bảng xếp hạng',
} as const;
