import type { LessonKind } from 'contracts';
import { COMMON } from '../../lang/index.ts';

export const TEXT = {
  ...COMMON,
  backPath: 'Về Lộ trình',
  skipLab: 'Bỏ qua để học bài sau',
  notReady: 'Bài này đang soạn',
  notReadyNote: 'Nội dung sẽ do người soạn bài cung cấp.',
  notBuilt: 'Màn này chưa dựng',
  notBuiltNote: { lab2d: 'Phòng thực hành 2D nằm ở giai đoạn 2.', lab3d: 'Phòng thực hành 3D nằm ở giai đoạn 3.', verify: 'Màn kiểm định nằm ở giai đoạn 5.', review: 'Ôn chương nằm ở giai đoạn 5.', theory: '' } satisfies Record<LessonKind, string>,
  exitLesson: 'Thoát, tiến độ đã được lưu',
  exitLab: 'Thoát, về Lộ trình',
  resultPicture: 'Con lắc đứng thẳng trên động cơ',
  passed: 'Đạt',
  notPassed: 'Chưa đạt',
  again: { 1: 'Làm lại để lấy thêm sao', 2: 'Làm lại để lấy sao thứ ba', 3: 'Làm lại' } as Record<number, string>,
  nextLesson: 'Bài tiếp theo',
} as const;
