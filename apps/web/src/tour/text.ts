import { COMMON, type Voice } from '../lang/index.ts';

export const TEXT = {
  ...COMMON,
  /** Theo thứ tự mũi tên đi qua. Khóa là giá trị data-tour đặt ở chỗ được chỉ. */
  steps: [
    { at: 'continue', title: (_: Voice) => 'Bấm vào đây để học', text: (v: Voice) => `Bài của ${v.you} luôn nằm sẵn ở đây.` },
    { at: 'chapters', title: (_: Voice) => 'Các chương ở dưới này', text: () => 'Bấm một chương để xem bài bên trong.' },
    { at: 'path', title: (_: Voice) => 'Lộ trình', text: () => 'Xem cả con đường, mỗi ngôi sao là một bài.' },
    { at: 'rank', title: (_: Voice) => 'Xếp hạng', text: () => 'Học để có XP và đua cùng lớp.' },
    { at: 'robot', title: (v: Voice) => `Robot của ${v.you}`, text: () => 'Tô màu, đội mũ, vẽ lên robot.' },
    { at: 'streak', title: (_: Voice) => 'Chuỗi ngày', text: () => 'Học mỗi ngày thì ngọn lửa sáng.' },
    { at: 'account', title: (_: Voice) => 'Tài khoản', text: () => 'Đổi cỡ chữ, âm thanh, mật khẩu.' },
  ],
  count: (no: number, all: number) => `${no}/${all}`,
  countLabel: (no: number, all: number) => `Chỗ ${no} trên ${all}`,
  understood: 'Đã hiểu',
  skip: 'Bỏ qua',
  doneTitle: (v: Voice) => `${v.You} rành đường rồi!`,
  doneText: (v: Voice) => `Giờ mình trang trí robot của ${v.you} nhé?`,
  decorate: 'Trang trí robot',
  start: 'Để sau',
} as const;
