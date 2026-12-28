import type { LessonKind } from 'contracts';
import { COMMON } from '../../lang/index.ts';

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
  exitLesson: 'Thoát, tiến độ đã được lưu',
  partFailed: 'Không tải được phòng thực hành',
  partFailedNote: 'Kiểm tra mạng rồi tải lại trang.',
  reload: 'Tải lại trang',
  exitLab: 'Thoát, về Lộ trình',
  passed: 'Đạt',
  notPassed: 'Chưa đạt',
  again: { 1: 'Làm lại để lấy thêm sao', 2: 'Làm lại để lấy sao thứ ba', 3: 'Làm lại' } as Record<number, string>,
  nextLesson: 'Bài tiếp theo',
} as const;
