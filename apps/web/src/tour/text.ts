import { COMMON, type Voice } from '../lang/index.ts';

export const TEXT = {
  ...COMMON,
  /** Theo thứ tự mũi tên đi qua. Khóa là giá trị data-tour đặt ở chỗ được chỉ. */
  steps: [
    { at: 'continue', title: () => 'Bấm vào đây để học', text: (v: Voice) => `Bài của ${v.you} luôn nằm sẵn ở đây.` },
    { at: 'chapters', title: () => 'Các chương ở dưới này', text: () => 'Bấm một chương để xem bài bên trong.' },
    { at: 'path', title: () => 'Lộ trình', text: () => 'Xem cả con đường, mỗi ngôi sao là một bài.' },
    { at: 'rank', title: () => 'Xếp hạng', text: () => 'Học để có XP và đua cùng lớp.' },
    { at: 'streak', title: () => 'Chuỗi ngày', text: () => 'Học mỗi ngày thì ngọn lửa sáng.' },
    { at: 'account', title: () => 'Tài khoản', text: () => 'Đổi cỡ chữ, âm thanh, mật khẩu.' },
  ],
  count: (no: number, all: number) => `${no}/${all}`,
  countLabel: (no: number, all: number) => `Chỗ ${no} trên ${all}`,
  understood: 'Đã hiểu',
  skip: 'Bỏ qua',
  doneTitle: (v: Voice) => `${v.You} rành đường rồi!`,
  doneText: (v: Voice) => `Sắp tới ${v.you} còn được trang trí robot của riêng mình.`,
  decorate: 'Trang trí robot',
  soon: 'Sắp mở',
  start: 'Vào học',
} as const;
