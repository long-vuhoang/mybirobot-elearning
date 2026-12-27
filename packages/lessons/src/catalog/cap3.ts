import type { Lesson } from '../types.ts';

export const CAP_3: Lesson[] = [
  {
    id: '3.1', level: 'Cấp 3', title: 'Từ khối lệnh sang code', status: 'ready',
    what: 'Gọi SDK bằng code, chờ lệnh xong bằng await, đọc thông báo lỗi.', who: 'Biết biến, hàm, vòng lặp.', why: 'Code làm được những việc khối lệnh quá dài dòng.',
    how: 'Sửa chương trình thiếu await, rồi viết lại bài hình vuông.',
    play: {
      mode: 'code', scene: { robot: 'biped' },
      starterCode: '// Chương trình này thiếu "await" ở một chỗ. Hãy tìm và sửa,\n// rồi cho robot đi hết hình vuông cạnh 50 cm.\nawait robot.start();\nrobot.moveBy(cm(50));\nawait robot.turnBy(deg(90));\n',
      checks: [{ kind: 'returnToStart', within: 0.4, minPath: 1.6 }],
    },
  },
  {
    id: '3.2', level: 'Cấp 3', title: 'Robot thấy 42 con số', status: 'planned',
    what: 'Quan sát của policy, thứ tự và hệ số của từng số.', who: 'Đã xong 3.1.', why: 'Đưa sai một hệ số thì policy đúng vẫn làm robot ngã.',
    how: 'Xem 42 số đổi theo thời gian, đoán nhóm nào là gì, rồi bật lỗi "quên hệ số vận tốc khớp".',
  },
  {
    id: '3.3', level: 'Cấp 3', title: 'Viết bộ điều khiển PD', status: 'planned',
    what: 'Tự viết hàm tính mô-men từ góc và vận tốc.', who: 'Đã xong 3.1.', why: 'Đây là lớp nằm giữa policy và động cơ ở gần như mọi robot chân.',
    how: 'Viết hàm cho một con lắc 2D, sau đó so với PD của SDK.',
  },
  {
    id: '3.4', level: 'Cấp 3', title: 'Bộ điều khiển đi tới đích', status: 'ready',
    what: 'Điều khiển phản hồi có vùng chết và giới hạn.', who: 'Đã xong 3.1.', why: 'Công thức đúng trên giấy vẫn thất bại nếu bỏ qua vùng chết.',
    how: 'Chạy bộ điều khiển tỉ lệ cho sẵn, thấy robot dừng trước đích, tìm nguyên nhân rồi sửa.',
    play: {
      mode: 'code', scene: { robot: 'biped', goal: { x: -0.8, y: 0.8, radius: 0.25 } },
      starterCode: '// Bộ điều khiển tỉ lệ: càng gần đích thì đi càng chậm.\n// Vì sao robot không tới được đích? Gợi ý: thử lệnh vận tốc 0,1 m/s.\nawait robot.start();\nfor (let i = 0; i < 150; i++) {\n  const { distance, bearing } = await robot.getGoal();\n  if (distance < 0.2) break;\n  await robot.setVelocity(0.3 * distance, 0.5 * bearing);\n  await robot.wait(0.1);\n}\nawait robot.stop();\n',
      checks: [{ kind: 'reachGoal' }, { kind: 'useCommands', commands: ['getGoal', 'setVelocity'] }],
    },
  },
  {
    id: '3.5', level: 'Cấp 3', title: 'Viết hàm phần thưởng', status: 'planned',
    what: 'Cộng trừ nhiều mục tiêu bằng trọng số, và lỗ hổng phần thưởng.', who: 'Đã xong 3.1.', why: 'Đây là việc chính khi tinh chỉnh robot thật.',
    how: 'Viết hàm thưởng, chạy trên các lần chạy ghi sẵn, rồi đổi với bạn để tìm lỗ hổng.',
  },
  {
    id: '3.6', level: 'Cấp 3', title: 'Tự train con lắc', status: 'planned',
    what: 'Học tăng cường: thử, nhận thưởng, thử tốt hơn.', who: 'Đã xong 3.5.', why: 'Thấy tận mắt phần thưởng biến thành hành vi.',
    how: 'Train con lắc 2D trên CPU, so hai hàm thưởng qua đường cong học. Cần gói train 2D riêng.',
  },
  {
    id: '3.7', level: 'Cấp 3', title: 'Khoảng cách mô phỏng và đời thật', status: 'planned',
    what: 'Đo độ bền của policy trên nhiều tình huống ngẫu nhiên.', who: 'Đã xong 3.1.', why: 'Một lần chạy đẹp không chứng minh được gì.',
    how: 'Quét một thông số, mỗi mức chạy nhiều seed, vẽ tỉ lệ không ngã.',
  },
  {
    id: '3.8', level: 'Cấp 3', title: 'Đồ án: đưa robot vào thế giới lạ', status: 'planned',
    what: 'Kết hợp đo, điều khiển và chẩn đoán.', who: 'Đã xong 3.4 và 3.7.', why: 'Giống việc của kỹ sư khi đưa policy ra robot thật.',
    how: 'Nhận robot có hai lỗi ẩn, tìm lỗi, viết chương trình vẫn tới đích, nộp báo cáo một trang.',
  },
];
