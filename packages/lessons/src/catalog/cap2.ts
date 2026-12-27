import type { Lesson } from '../types.ts';

export const CAP_2: Lesson[] = [
  {
    id: '2.1', level: 'Cấp 2', title: 'Khớp xoay bao nhiêu?', status: 'ready',
    what: 'Góc khớp, dấu của góc và giới hạn khớp.', who: 'Biết góc trong hình học.', why: 'Mọi cử động của robot là các góc khớp thay đổi.',
    how: 'Robot treo trên dây. Bắt chước tư thế nhấc chân trái: hông -45°, gối -80°. Thử góc quá lớn để thấy robot dừng ở biên.',
    play: {
      mode: 'blocks', scene: { robot: 'biped', suspended: true }, blocks: ['robot_start', 'leg_joint', 'robot_wait'],
      checks: [{ kind: 'jointsNear', pose: { left_hip_pitch: -0.785, left_knee: -1.396 }, tolerance: 0.12 }],
    },
  },
  {
    id: '2.2', level: 'Cấp 2', title: 'Lò xo và giảm chấn', status: 'planned',
    what: 'Khớp giữ góc như lò xo (Kp), có hãm (Kd).', who: 'Đã xong 2.1.', why: 'Lò xo mềm thì robot sụp, hãm ít thì khớp rung.',
    how: 'Kéo hai thanh trượt cho khớp gối, xem đồ thị góc muốn và góc thật.',
  },
  {
    id: '2.3', level: 'Cấp 2', title: 'Robot cảm thấy gì?', status: 'planned',
    what: 'Cảm biến và vòng lặp: policy nghĩ 50 lần mỗi giây, động cơ chỉnh 1.000 lần mỗi giây.', who: 'Đã xong 2.1.', why: 'Robot đứng được nhờ liên tục cảm nhận và sửa.',
    how: 'Đẩy robot từ nhẹ tới mạnh và xem đồ thị độ nghiêng.',
  },
  {
    id: '2.4', level: 'Cấp 2', title: 'Lệnh khác kết quả', status: 'ready',
    what: 'Sai số giữa điều mình yêu cầu và điều robot làm.', who: 'Biết quãng đường = vận tốc × thời gian.', why: 'Đây là gốc của mọi vấn đề khi đưa robot ra đời thật.',
    how: 'Tính số giây để đi 2 m với 50 cm/s, chạy thử, thấy robot dừng thiếu, rồi chỉnh lại.',
    play: {
      mode: 'blocks', scene: { robot: 'biped', goal: { x: 2, y: 0, radius: 0.15 } }, blocks: ['robot_start', 'robot_velocity', 'robot_wait', 'robot_stop', 'robot_sensor', 'show_number'],
      checks: [{ kind: 'reachGoal' }, { kind: 'useCommands', commands: ['setVelocity'] }],
    },
  },
  {
    id: '2.5', level: 'Cấp 2', title: 'Tự sửa đường đi', status: 'ready',
    what: 'Phản hồi: đo, so với đích, sửa, lặp lại.', who: 'Đã xong 2.4.', why: 'Sai số luôn có, nên robot phải tự sửa thay vì tin vào lệnh.',
    how: 'Ghép vòng lặp "lệch hướng thì xoay, đúng hướng thì đi". Robot trong bài bị lệch gốc khớp gối trái.',
    play: {
      mode: 'blocks', scene: { robot: 'biped', goal: { x: 1.4, y: 0.8, radius: 0.35 }, faults: { jointOffset: { left_knee: 0.1 } } },
      blocks: ['robot_start', 'controls_whileUntil', 'controls_ifelse', 'logic_compare', 'robot_goal', 'math_number', 'robot_velocity', 'robot_wait', 'robot_stop'],
      checks: [{ kind: 'reachGoal' }, { kind: 'useCommands', commands: ['getGoal', 'setVelocity'] }],
    },
  },
  {
    id: '2.6', level: 'Cấp 2', title: 'Chấm điểm cho robot', status: 'planned',
    what: 'Phần thưởng là cách nói cho robot biết thế nào là tốt.', who: 'Đã xong 2.4.', why: 'Robot học theo đúng thứ mình thưởng, kể cả khi mình thưởng nhầm.',
    how: 'Xem 5 lần chạy ghi sẵn, ghép công thức thưởng, xem công thức xếp hạng lần nào cao nhất.',
  },
  {
    id: '2.7', level: 'Cấp 2', title: 'Phòng phá hoại', status: 'ready',
    what: 'Thí nghiệm mỗi lần chỉ đổi một thứ.', who: 'Đã xong 2.4.', why: 'Đổi hai thứ cùng lúc thì không biết cái nào gây ra kết quả.',
    how: 'Đoán ngưỡng, chạy nhiều mức, ghi bảng, tìm chỗ robot bắt đầu ngã.',
    play: {
      mode: 'blocks', scene: { robot: 'biped' }, blocks: ['robot_start', 'robot_velocity', 'robot_wait', 'robot_stop', 'robot_sensor', 'show_number'],
      faultControls: [
        { fault: 'delayMs', label: 'Tín hiệu chậm (mili giây)', min: 0, max: 60, step: 5, value: 0 },
        { fault: 'friction', label: 'Ma sát sàn', min: 0.05, max: 1, step: 0.05, value: 1 },
        { fault: 'kpScale', label: 'Độ cứng khớp', min: 0.3, max: 1.5, step: 0.1, value: 1 },
        { fault: 'torqueScale', label: 'Sức động cơ', min: 0.2, max: 1, step: 0.1, value: 1 },
        { fault: 'extraMass', label: 'Đeo thêm (kg)', min: 0, max: 10, step: 1, value: 0 },
      ],
      checks: [{ kind: 'useCommands', commands: ['start', 'setVelocity'] }],
    },
  },
  {
    id: '2.8', level: 'Cấp 2', title: 'Bác sĩ robot', status: 'planned',
    what: 'Chẩn đoán một lỗi ẩn.', who: 'Đã xong 2.5 và 2.7.', why: 'Kỹ sư thật cũng chỉ thấy triệu chứng, không thấy nguyên nhân.',
    how: 'Có 5 lần thử, mỗi lần đổi một thứ, rồi viết kết luận kèm bằng chứng.',
  },
  {
    id: 'T4', level: 'Cấp 2', title: 'Nâng khay bằng hai tay', status: 'ready',
    what: 'Phối hợp: hai tay phải đi cùng nhịp.', who: 'Đã xong T3.', why: 'Một tay nhanh hơn thì khay nghiêng và rơi.',
    how: 'Thử nâng bằng một tay và xem robot từ chối, rồi chọn "cả hai" cho mỗi bước.',
    play: {
      mode: 'blocks', scene: { robot: 'arms', objects: [{ type: 'tray', name: 'tray', x: 0.34, y: 0 }] },
      blocks: ['robot_start', 'arm_move_to_object', 'arm_close', 'arm_open', 'arm_move_by', 'robot_wait'],
      checks: [{ kind: 'liftObject', object: 'tray', height: 0.07 }],
    },
  },
  {
    id: 'T5', level: 'Cấp 2', title: 'Tự nghĩ ra tư thế', status: 'ready',
    what: 'Một tư thế là tập hợp các góc khớp.', who: 'Đã xong T1.', why: 'Hiểu bên trong lệnh "vẫy tay" có gì, và tự tạo động tác mới.',
    how: 'Xoay từng khớp để làm người mẫu, vận động viên hoặc điệu nhảy của riêng mình.',
    play: {
      mode: 'blocks', scene: { robot: 'arms' }, blocks: ['robot_start', 'arm_joint', 'arm_home', 'robot_wait', 'controls_repeat_ext'],
      checks: [{ kind: 'useCommands', commands: ['setJoint'] }],
    },
  },
];
