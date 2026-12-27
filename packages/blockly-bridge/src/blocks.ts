import type { CommandName } from 'mybirobot-sdk';
import { ARM_LABELS, ARM_OR_BOTH_LABELS, JOINT_LABELS, type Options } from './labels.ts';

type Field = { type: 'field_dropdown'; name: string; options: Options } | { type: 'field_input'; name: string; text: string };
type Input = Field | { type: 'input_value'; name: string; check: 'Number' };

interface BlockSpec {
  /** Lệnh SDK mà khối gọi. null nếu khối chỉ in ra màn hình. */
  command: CommandName | null;
  message: string;
  inputs: Input[];
  /** Khối trả về giá trị thay vì là một bước. */
  output?: 'Number' | 'Boolean';
  color: number;
  /** Số mặc định gắn sẵn vào các ô khi kéo khối ra. */
  defaults?: Record<string, number>;
  /** Biểu thức JavaScript. `field` là giá trị ô chọn, `value` là code của ô số. */
  code: (read: { field: (name: string) => string; value: (name: string) => string }) => string;
}

const dropdown = (name: string, options: Options): Input => ({ type: 'field_dropdown', name, options });
const text = (name: string, value: string): Input => ({ type: 'field_input', name, text: value });
const number = (name: string): Input => ({ type: 'input_value', name, check: 'Number' });
const quote = (value: string): string => JSON.stringify(value);

const MOVE = 210;
const ARM = 25;
const SENSE = 160;
const DIRECTIONS: Options = [['lên', 'up'], ['xuống', 'down'], ['ra trước', 'forward'], ['về sau', 'back'], ['sang trái', 'left'], ['sang phải', 'right']];
const DIRECTION_ARGS: Record<string, (distance: string) => string> = {
  up: (d) => `0, 0, ${d}`, down: (d) => `0, 0, -${d}`, forward: (d) => `${d}, 0, 0`, back: (d) => `-${d}, 0, 0`, left: (d) => `0, ${d}, 0`, right: (d) => `0, -${d}, 0`,
};

/**
 * Mỗi khối là đúng một lời gọi SDK, không có logic điều khiển riêng.
 * Thêm khối mới: thêm một mục ở đây, rồi ghi tên khối vào bài học.
 */
export const BLOCKS = {
  robot_start: { command: 'start', message: 'khởi động robot', inputs: [], color: MOVE, code: () => 'await robot.start()' },
  robot_wait: { command: 'wait', message: 'chờ %1 giây', inputs: [number('SECONDS')], defaults: { SECONDS: 1 }, color: MOVE, code: ({ value }) => `await robot.wait(${value('SECONDS')})` },
  robot_move: {
    command: 'moveBy', message: 'đi %1 %2 cm', color: MOVE, defaults: { DISTANCE: 50 },
    inputs: [dropdown('DIRECTION', [['tới', '1'], ['lùi', '-1']]), number('DISTANCE')],
    code: ({ field, value }) => `await robot.moveBy(${field('DIRECTION') === '-1' ? '-' : ''}cm(${value('DISTANCE')}))`,
  },
  robot_turn: {
    command: 'turnBy', message: 'xoay %1 %2 độ', color: MOVE, defaults: { ANGLE: 90 },
    inputs: [dropdown('DIRECTION', [['trái', '1'], ['phải', '-1']]), number('ANGLE')],
    code: ({ field, value }) => `await robot.turnBy(${field('DIRECTION') === '-1' ? '-' : ''}deg(${value('ANGLE')}))`,
  },
  robot_velocity: {
    command: 'setVelocity', message: 'đặt vận tốc: tới %1 cm/s, xoay trái %2 độ/s', color: MOVE, defaults: { FORWARD: 50, TURN: 0 },
    inputs: [number('FORWARD'), number('TURN')],
    code: ({ value }) => `await robot.setVelocity(cm(${value('FORWARD')}), deg(${value('TURN')}))`,
  },
  robot_stop: { command: 'stop', message: 'dừng lại', inputs: [], color: MOVE, code: () => 'await robot.stop()' },
  robot_goal: {
    command: 'getGoal', message: '%1', inputs: [dropdown('WHAT', [['khoảng cách tới cờ (cm)', 'distance'], ['cờ lệch bên trái (độ)', 'bearing']])], output: 'Number', color: SENSE,
    code: ({ field }) => (field('WHAT') === 'bearing' ? 'toDegrees((await robot.getGoal()).bearing)' : '(await robot.getGoal()).distance * 100'),
  },
  robot_sensor: {
    command: 'getState', message: '%1', output: 'Number', color: SENSE,
    inputs: [dropdown('WHAT', [['độ nghiêng (độ)', 'tilt'], ['độ cao thân (cm)', 'height'], ['tốc độ tới (cm/s)', 'speed'], ['quãng đường theo trục x (cm)', 'x']])],
    code: ({ field }) => ({
      tilt: 'toDegrees((await robot.getState()).tilt)', height: '(await robot.getState()).position.z * 100',
      speed: '(await robot.getState()).velocity.vx * 100', x: '(await robot.getState()).position.x * 100',
    })[field('WHAT')]!,
  },
  leg_joint: {
    command: 'setJoint', message: 'xoay khớp %1 tới %2 độ', inputs: [dropdown('JOINT', JOINT_LABELS.biped), number('ANGLE')], defaults: { ANGLE: 30 }, color: MOVE,
    code: ({ field, value }) => `await robot.setJoint(${quote(field('JOINT'))}, deg(${value('ANGLE')}))`,
  },

  arm_wave: { command: 'wave', message: 'vẫy tay %1', inputs: [dropdown('ARM', ARM_OR_BOTH_LABELS)], color: ARM, code: ({ field }) => `await robot.wave(${quote(field('ARM'))})` },
  arm_home: { command: 'home', message: 'đưa hai tay về chỗ sẵn sàng', inputs: [], color: ARM, code: () => 'await robot.home()' },
  arm_move_to_object: {
    command: 'moveGripperTo', message: 'đưa tay %1 tới %2', inputs: [dropdown('ARM', ARM_OR_BOTH_LABELS), text('OBJECT', 'cube')], color: ARM,
    code: ({ field }) => `await robot.moveGripperTo(${quote(field('ARM'))}, ${quote(field('OBJECT'))})`,
  },
  arm_move_to_point: {
    command: 'moveGripper', message: 'đưa tay %1 tới x %2 y %3 z %4 cm', color: ARM, defaults: { X: 34, Y: 12, Z: 15 },
    inputs: [dropdown('ARM', ARM_LABELS), number('X'), number('Y'), number('Z')],
    code: ({ field, value }) => `await robot.moveGripper(${quote(field('ARM'))}, cm(${value('X')}), cm(${value('Y')}), cm(${value('Z')}))`,
  },
  arm_move_by: {
    command: 'moveGripperBy', message: 'dời tay %1 %2 %3 cm', color: ARM, defaults: { DISTANCE: 10 },
    inputs: [dropdown('ARM', ARM_OR_BOTH_LABELS), dropdown('DIRECTION', DIRECTIONS), number('DISTANCE')],
    code: ({ field, value }) => `await robot.moveGripperBy(${quote(field('ARM'))}, ${DIRECTION_ARGS[field('DIRECTION')]!(`cm(${value('DISTANCE')})`)})`,
  },
  arm_close: { command: 'closeGripper', message: 'kẹp tay %1', inputs: [dropdown('ARM', ARM_OR_BOTH_LABELS)], color: ARM, code: ({ field }) => `await robot.closeGripper(${quote(field('ARM'))})` },
  arm_open: { command: 'openGripper', message: 'mở tay %1', inputs: [dropdown('ARM', ARM_OR_BOTH_LABELS)], color: ARM, code: ({ field }) => `await robot.openGripper(${quote(field('ARM'))})` },
  arm_object_position: {
    command: 'getObject', message: 'vị trí %1 của %2 (cm)', output: 'Number', color: SENSE,
    inputs: [dropdown('AXIS', [['x', 'x'], ['y', 'y'], ['z', 'z']]), text('OBJECT', 'cube')],
    code: ({ field }) => `(await robot.getObject(${quote(field('OBJECT'))})).${field('AXIS')} * 100`,
  },
  arm_joint: {
    command: 'setJoint', message: 'xoay khớp %1 tới %2 độ', inputs: [dropdown('JOINT', JOINT_LABELS.arms), number('ANGLE')], defaults: { ANGLE: -45 }, color: ARM,
    code: ({ field, value }) => `await robot.setJoint(${quote(field('JOINT'))}, deg(${value('ANGLE')}))`,
  },

  show_number: { command: null, message: 'hiện %1', inputs: [number('VALUE')], defaults: { VALUE: 0 }, color: 290, code: ({ value }) => `log(${value('VALUE')})` },
} satisfies Record<string, BlockSpec>;

/** Khối có sẵn của Blockly được phép dùng trong bài học. */
export const BUILT_IN_BLOCKS = ['controls_repeat_ext', 'controls_whileUntil', 'controls_if', 'controls_ifelse', 'logic_compare', 'logic_operation', 'math_number', 'math_arithmetic', 'math_single'] as const;

export type RobotBlockName = keyof typeof BLOCKS;
export type BlockName = RobotBlockName | (typeof BUILT_IN_BLOCKS)[number];
export type { BlockSpec };
