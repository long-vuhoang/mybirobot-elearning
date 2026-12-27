import type { Lesson } from '../types.ts';

export const CAP_1: Lesson[] = [
  {
    id: '1.1', level: 'Cấp 1', title: 'Robot này là ai?', status: 'planned',
    what: 'Robot chân có thân, hai chân và 10 khớp. Robot tay có hai tay, mỗi tay 7 khớp và một bàn kẹp.',
    who: 'Chưa biết gì.', why: 'Phải biết robot có gì thì mới biết ra lệnh gì.',
    how: 'Xoay camera, bấm vào từng khớp để nó sáng lên, ghép tên với bộ phận trên người mình.',
  },
  {
    id: '1.2', level: 'Cấp 1', title: 'Bật robot đúng cách', status: 'ready',
    what: 'Chương trình chạy theo thứ tự.', who: 'Đã xong 1.1.', why: 'Máy móc làm theo thứ tự, sai thứ tự thì từ chối hoặc hỏng.',
    how: 'Thử cho robot đi ngay và xem robot từ chối, rồi đặt khối "khởi động robot" lên đầu.',
    play: {
      mode: 'blocks', scene: { robot: 'biped' }, blocks: ['robot_start', 'robot_move', 'robot_wait'],
      checks: [{ kind: 'useCommands', commands: ['start', 'moveBy'] }],
    },
  },
  {
    id: '1.3', level: 'Cấp 1', title: 'Đi tới lá cờ', status: 'ready',
    what: 'Chương trình là một chuỗi lệnh.', who: 'Đã xong 1.2.', why: 'Robot làm đúng lệnh, không đoán ý mình.',
    how: 'Đoán cần đi mấy bước và xoay bao nhiêu độ, ghép khối, chạy, sửa lại.',
    play: {
      mode: 'blocks', scene: { robot: 'biped', goal: { x: 1, y: 1, radius: 0.3 } }, blocks: ['robot_start', 'robot_move', 'robot_turn'],
      checks: [{ kind: 'reachGoal' }],
    },
  },
  {
    id: '1.4', level: 'Cấp 1', title: 'Đi hình vuông', status: 'ready',
    what: 'Vòng lặp thay cho việc chép lại lệnh.', who: 'Đã xong 1.3.', why: 'Lặp giúp chương trình ngắn và dễ sửa.',
    how: 'Làm một cạnh và một góc, rồi bọc trong khối "lặp lại 4 lần".',
    play: {
      mode: 'blocks', scene: { robot: 'biped' }, blocks: ['robot_start', 'controls_repeat_ext', 'robot_move', 'robot_turn'],
      checks: [{ kind: 'returnToStart', within: 0.4, minPath: 1.6 }],
    },
  },
  {
    id: '1.5', level: 'Cấp 1', title: 'Tới gần thì dừng', status: 'ready',
    what: 'Điều kiện: robot nhìn khoảng cách để quyết định.', who: 'Đã xong 1.4.', why: 'Khi cờ đổi chỗ, chương trình biết nhìn vẫn đúng.',
    how: 'Dùng khối "lặp lại cho đến khi" khoảng cách tới cờ nhỏ hơn 30 cm.',
    play: {
      mode: 'blocks', scene: { robot: 'biped', goal: { x: 1.4, y: 0, radius: 0.35 } }, blocks: ['robot_start', 'controls_whileUntil', 'logic_compare', 'robot_goal', 'math_number', 'robot_move'],
      checks: [{ kind: 'reachGoal' }, { kind: 'useCommands', commands: ['getGoal'] }],
    },
  },
  {
    id: '1.6', level: 'Cấp 1', title: 'Điều gì làm robot ngã?', status: 'ready',
    what: 'Thế giới thật có sàn trơn, đồ nặng, tín hiệu chậm.', who: 'Đã xong 1.2.', why: 'Đây là lý do robot ngoài đời khó hơn robot trong máy.',
    how: 'Đoán trước, rồi kéo từng thanh trượt và chạy lại cùng một chương trình.',
    play: {
      mode: 'blocks', scene: { robot: 'biped' }, blocks: ['robot_start', 'robot_move'],
      faultControls: [
        { fault: 'friction', label: 'Độ bám của sàn', min: 0.1, max: 1, step: 0.1, value: 1 },
        { fault: 'extraMass', label: 'Đeo thêm (kg)', min: 0, max: 8, step: 1, value: 0 },
        { fault: 'delayMs', label: 'Tín hiệu chậm (mili giây)', min: 0, max: 60, step: 10, value: 0 },
      ],
      checks: [{ kind: 'useCommands', commands: ['start', 'moveBy'] }],
    },
  },
  {
    id: 'T1', level: 'Cấp 1', title: 'Robot chào bạn', status: 'ready',
    what: 'Một lệnh có sẵn làm nhiều khớp cử động cùng lúc.', who: 'Đã xong 1.2.', why: 'Thấy ngay robot làm được điều thân quen.',
    how: 'Khởi động, vẫy tay trái, tay phải, rồi cả hai tay.',
    play: {
      mode: 'blocks', scene: { robot: 'arms' }, blocks: ['robot_start', 'arm_wave', 'robot_wait'],
      checks: [{ kind: 'useCommands', commands: ['wave'] }],
    },
  },
  {
    id: 'T2', level: 'Cấp 1', title: 'Đưa tay, kẹp, mở', status: 'ready',
    what: 'Tọa độ trên bàn: x là phía trước, y là bên trái, z là lên cao.', who: 'Đã xong T1.', why: 'Mọi việc của tay đều bắt đầu từ đưa tay tới đúng chỗ.',
    how: 'Đưa tay tới một điểm, dời lên xuống, rồi kẹp và mở.',
    play: {
      mode: 'blocks', scene: { robot: 'arms' }, blocks: ['robot_start', 'arm_move_to_point', 'arm_move_by', 'arm_close', 'arm_open', 'arm_home'],
      checks: [{ kind: 'useCommands', commands: ['moveGripper', 'closeGripper', 'openGripper'] }],
    },
  },
  {
    id: 'T3', level: 'Cấp 1', title: 'Nhặt khối vuông', status: 'ready',
    what: 'Chia việc lớn thành bước nhỏ: tới, kẹp, nhấc.', who: 'Đã xong T2.', why: 'Robot nhà máy cũng nhặt đồ theo đúng ba bước này.',
    how: 'Đoán thứ tự ba khối, chạy thử, rồi đổi tay hoặc đổi chỗ khối vuông.',
    play: {
      mode: 'blocks', scene: { robot: 'arms', objects: [{ type: 'cube', name: 'cube', x: 0.35, y: 0.12 }] },
      blocks: ['robot_start', 'arm_move_to_object', 'arm_close', 'arm_open', 'arm_move_by'],
      checks: [{ kind: 'liftObject', object: 'cube', height: 0.1 }],
    },
  },
];
