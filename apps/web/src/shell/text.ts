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
  full: { open: 'Mở tràn màn hình', close: 'Thoát tràn màn hình', cancel: 'Đóng', swipe: 'Vuốt lên để giấu thanh trình duyệt', install: 'Muốn lần nào cũng tràn màn hình: bấm nút Chia sẻ của Safari, chọn Thêm vào Màn hình chính, rồi mở web từ đó.' },
  /** Hòm thư góp ý. Khóa của screens là khuôn địa chỉ, khớp từ trên xuống. */
  mail: {
    open: 'Góp ý cho màn này', title: 'Góp ý', close: 'Đóng', about: 'Màn', kind: 'Loại góp ý', role: 'Người gửi', text: 'Nội dung góp ý',
    kinds: { bug: 'Lỗi', content: 'Nội dung', experience: 'Trải nghiệm' }, roles: { student: 'Học sinh', teacher: 'Giáo viên', tester: 'Người thử' },
    hints: { bug: 'Bấm gì thì bị lỗi? Màn hiện ra thế nào?', content: 'Câu nào sai, khó hiểu, hay thiếu?', experience: 'Chỗ nào khó chịu, chỗ nào thích?' },
    privacy: 'Đừng ghi tên, số điện thoại hay mật khẩu.', send: 'Gửi', sending: 'Đang gửi…', failed: 'Chưa gửi được. Nội dung vẫn còn ở đây, lát nữa bấm Gửi lại nhé.',
    sent: 'Đã gửi', thanks: (v: Voice) => `Cảm ơn ${v.you} đã góp ý.`, done: 'Xong',
  },
  screens: {
    '/': 'Trang chủ', '/lo-trinh': 'Lộ trình', '/xep-hang': 'Xếp hạng', '/tai-khoan': 'Tài khoản', '/dang-nhap': 'Đăng nhập', '/chao': 'Lời chào', '/huong-dan': 'Hướng dẫn trên Trang chủ',
    '/hoc/[^/]+': 'Bài học', '/hoc/[^/]+/ket-qua': 'Kết quả bài học', '/hoc/[^/]+/xong': 'Kết thúc bài học',
    '/playground': 'Sảnh Playground', '/playground/tro-choi': 'Chọn trò', '/playground/trang-tri': 'Trang trí robot', '/playground/lap-robot': 'Lắp robot', '/playground/choi/.+': 'Trò chơi', '/playground/xep-hang/.+': 'Xếp hạng trò chơi',
  },
  toLight: 'Đổi sang nền sáng',
  toDark: 'Đổi sang nền tối',
  loadFailed: 'Chưa tải được trang này',
  loadFailedNote: 'Kiểm tra mạng rồi thử lại.',
  tryAgain: 'Thử lại',
  waiting: 'Chờ mạng',
  waitingNote: ({ you }: Voice) => `Chưa có mạng. Câu trả lời của ${you} đang được giữ trong máy này và sẽ tự gửi khi có mạng.`,
} as const;
