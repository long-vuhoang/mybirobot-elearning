import { COMMON, type Voice } from '../lang/index.ts';

export const TEXT = {
  ...COMMON,
  brandHome: 'MyBiRobot, về trang chủ',
  mainNav: 'Chính',
  home: 'Trang chủ',
  path: 'Lộ trình',
  rank: 'Xếp hạng',
  playground: 'Playground',
  locked: 'chưa mở',
  account: 'Tài khoản',
  toLight: 'Đổi sang nền sáng',
  toDark: 'Đổi sang nền tối',
  loadFailed: 'Chưa tải được trang này',
  loadFailedNote: 'Kiểm tra mạng rồi thử lại.',
  tryAgain: 'Thử lại',
  waiting: 'Chờ mạng',
  waitingNote: ({ you }: Voice) => `Chưa có mạng. Câu trả lời của ${you} đang được giữ trong máy này và sẽ tự gửi khi có mạng.`,
} as const;
