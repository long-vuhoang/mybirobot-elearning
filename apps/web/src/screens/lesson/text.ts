import type { LessonKind } from 'contracts';
import { COMMON, type Voice } from '../../lang/index.ts';

export const TEXT = {
  ...COMMON,
  backPath: 'Về Lộ trình',
  skipLab: 'Bỏ qua để học bài sau',
  opening: (title: string) => `Đang mở bài ${title}`,
  chapterLine: (no: number, title: string) => `Chương ${no}: ${title}`,
  notReady: 'Bài này đang soạn',
  notReadyNote: 'Nội dung sẽ do người soạn bài cung cấp.',
  notBuilt: 'Màn này chưa dựng',
  notBuiltNote: { lab2d: 'Phòng thực hành 2D nằm ở giai đoạn 2.', lab3d: 'Phần này của phòng 3D đang được dựng.', verify: 'Màn kiểm định nằm ở giai đoạn 5.', review: 'Ôn chương nằm ở giai đoạn 5.', theory: '' } satisfies Record<LessonKind, string>,
  redoTitle: (n: number) => `Còn ${n} câu cần làm lại`,
  redoNote: (v: Voice) => `${v.You} làm lại những câu này để mở bài tiếp theo.`,
  redo: 'Làm lại',
  finished: 'Xong bài rồi!',
  practised: 'Ôn lại xong rồi!',
  xpGained: (n: number) => `Được cộng ${n} XP.`,
  hadXp: (v: Voice) => `${v.You} đã có XP cho bài này rồi.`,
  onward: 'Tiếp tục',
  /** Hiện ngẫu nhiên một câu sau khi XP chạy xong. */
  cheers: [
    (v: Voice) => `${v.You} làm tốt lắm!`,
    (v: Voice) => `${v.You} vừa hiểu thêm một điều mới về robot!`,
    () => 'Chắc tay lắm, cứ thế mà tiến!',
    () => 'Thêm một bài nữa đã nằm trong tay!',
    () => 'Kiên trì như vậy thì bài nào cũng qua!',
    (v: Voice) => `Robot đang chờ ${v.you} ở bài tiếp theo!`,
  ],
  xpEarned: (n: number) => `Được ${n} XP từ lúc mở bài`,
  leave: {
    open: 'Thoát khỏi bài',
    title: 'Thoát khỏi bài học?',
    stay: 'Học tiếp',
    go: 'Thoát',
    notes: {
      saved: (v: Voice) => `${v.You} đang học dở. Lần sau vào lại sẽ tiếp tục từ đúng câu này.`,
      again: (v: Voice) => `${v.You} đang ôn lại bài đã xong. Lần sau vào lại sẽ bắt đầu từ câu đầu.`,
      draft: (v: Voice) => `Phần ${v.you} đang làm được giữ lại cho tới khi đóng trình duyệt. Chưa bấm Nộp bài thì chưa có sao mới.`,
    },
  },
  partFailed: 'Không tải được phòng thực hành',
  partFailedNote: 'Kiểm tra mạng rồi tải lại trang.',
  reload: 'Tải lại trang',
  passed: 'Đạt',
  notPassed: 'Chưa đạt',
  again: { 1: 'Làm lại để lấy thêm sao', 2: 'Làm lại để lấy sao thứ ba', 3: 'Làm lại' } as Record<number, string>,
} as const;
