import { COMMON, type Voice } from '../lang/index.ts';

const GAMES = 'Phim: China Daily. Đại hội thể thao robot hình người thế giới, Bắc Kinh 2025';
export const TEXT = {
  ...COMMON,
  progress: 'Lời chào',
  skip: 'Bỏ qua',
  back: 'Quay lại',
  next: 'Tiếp tục',
  start: 'Thích! Bắt đầu thôi',
  finish: 'Vào học thôi',
  chapter: (no: number) => `Chương ${no}`,
  hello: (name: string) => `Chào ${name}!`,
  helloLine: (v: Voice) => `${v.You} sẵn sàng gặp robot chưa?`,
  dance: { title: 'Robot biết nhảy múa, đá bóng', clips: ['Nhảy múa', 'Đá bóng'], source: GAMES },
  run: { title: 'Chạy 100 m chỉ 8,64 giây', line: 'Nhanh hơn cả Usain Bolt: 9,58 giây', clips: ['Chạy', 'Đấm bốc'], source: 'Phim: China Daily, Bắc Kinh 2025. Kỷ lục: đại hội 2026, theo beijing.gov.cn' },
  biped: { title: 'Đây là MyBipedal', line: 'Robot hai chân, đi được ngoài đời thật' },
  arms: { title: 'Còn đây là MyBimanual', line: 'Robot hai tay, biết cầm nắm', source: 'Phim quay trong mô phỏng' },
  ask: (v: Voice) => `${v.You} có thích không?`,
  askLine: (v: Voice) => `${v.You} cũng sẽ hiểu cách làm ra những robot này`,
  build: { title: 'Tự tay lắp robot', line: 'Lắp vỏ, nối mạch, đưa pin vào rồi bật thử', clips: ['Lắp vỏ', 'Nối mạch', 'Bật thử'] },
  playground: { title: 'MyBiRobot Playground', line: 'Cho robot thi tài, đua cùng bạn', clips: ['Thi chạy', 'Sân bóng', 'Trượt patin'] },
} as const;

/** Học xong chương này biết gì, nói trong một câu ngắn. Chương chưa có câu ở đây thì lấy lời giới thiệu trong lộ trình. */
export const LEARNS: Record<string, string> = {
  'lop5.c1': 'Robot có những bộ phận nào?',
  'lop5.c2': 'Vì sao cầm vật ở xa lại mỏi tay?',
  'lop5.c3': 'Cái gì làm khớp robot quay?',
  'lop5.c4': 'Ghép khối để robot đi đúng chỗ',
  'lop5.c5': 'Thưởng đúng thì robot học đúng',
  'thcs.c1': 'Đếm khớp, đọc góc, tạo tư thế',
  'thcs.c2': 'Tính lực quay, chọn đúng động cơ',
  'thcs.c3': 'Làm sao để khớp không lắc, không lệch?',
  'thcs.c4': 'Vì sao robot ngã?',
  'thcs.c5': 'Dạy robot bằng điểm thưởng',
  'thpt.c1': 'Trọng lực kéo khớp mạnh cỡ nào?',
  'thpt.c2': 'Tự viết bộ điều khiển PD',
  'thpt.c3': 'Robot tự học bằng cách nào?',
  'thpt.c4': 'Chặn robot ăn gian để lấy điểm',
  'thpt.c5': 'Policy nào chịu được ngoài đời?',
};
