import type { Level } from 'contracts';
import { COMMON, type Voice } from '../../lang/index.ts';

export const TEXT = {
  ...COMMON,
  loginTitle: 'Vào học',
  loginNote: 'Dùng tài khoản nhà trường phát. Bài học sẽ tự đúng với lớp của người đăng nhập.',
  schoolCode: 'Mã trường',
  password: 'Mật khẩu',
  login: 'Đăng nhập',
  forgot: 'Quên mật khẩu? Nhờ thầy cô chủ nhiệm đặt lại.',
  loginRobot: 'Robot hai chân MyBipedal',
  firstTitle: ({ you }: Voice) => `Đặt mật khẩu của riêng ${you}`,
  firstNote: ({ You }: Voice) => `Mật khẩu nhà trường phát chỉ để vào lần đầu. ${You} đặt mật khẩu mới, nhớ kỹ và đừng cho người khác biết.`,
  givenPassword: 'Mật khẩu nhà trường phát',
  newPassword: 'Mật khẩu mới',
  newPasswordRule: 'Ít nhất 8 ký tự.',
  repeatPassword: 'Nhập lại mật khẩu mới',
  mismatch: 'Hai lần nhập chưa giống nhau.',
  savePassword: 'Lưu và vào học',
  saveStaffPassword: 'Lưu và tiếp tục',
  notMe: (name: string) => `Không phải ${name}? Đăng xuất`,
  tourTitle: 'Demo trọn vẹn, đi giới thiệu',
  tours: { lop5: 'Tiểu học', thcs: 'THCS', thpt: 'THPT' } satisfies Record<Level, string>,
  tourNote: 'Mỗi lần bấm là bắt đầu lại từ đầu: phần chào, hướng dẫn, ba bài ngắn, rồi Playground. Bài thứ ba chọn 2D hoặc 3D.',
  demoTitle: 'Bản duyệt: vào bằng tài khoản mẫu',
  demoAdmin: 'Quản trị trường',
  demoNote: (school: string, usernames: string[], password: string) => `Muốn thử như học sinh thật thì gõ tay: mã trường ${school}, tên ${usernames.join(', ')}, mật khẩu ban đầu ${password}.`,
} as const;
