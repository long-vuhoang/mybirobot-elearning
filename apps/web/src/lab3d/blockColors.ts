/** Màu của từng khối lệnh, theo nhóm trong tokens.css. Gán từ phía web nên đổi được theo nền sáng, tối mà không phải sửa SDK. */
import { BLOCKS, Blockly, BUILT_IN_BLOCKS, type BlockName } from 'blockly-bridge';

/** Tên nhóm và biến CSS của nó. Nền tối dùng chung một màu cho ba nhóm lệnh, đúng thiết kế. */
const GROUPS = { start: '--block-start', move: '--block-move', turn: '--block-turn', control: '--brand-deep', sense: '--robot-motor' } as const;
type Group = keyof typeof GROUPS;

const GROUP_OF: Record<BlockName, Group> = {
  robot_start: 'start', robot_wait: 'start', robot_stop: 'start', arm_home: 'start', show_number: 'start',
  robot_move: 'move', robot_velocity: 'move', arm_move_to_object: 'move', arm_move_to_point: 'move', arm_move_by: 'move',
  robot_turn: 'turn', leg_joint: 'turn', arm_joint: 'turn', arm_wave: 'turn', arm_close: 'turn', arm_open: 'turn',
  controls_repeat_ext: 'control', controls_whileUntil: 'control', controls_if: 'control', controls_ifelse: 'control',
  robot_goal: 'sense', robot_sensor: 'sense', arm_object_position: 'sense', logic_compare: 'sense', logic_operation: 'sense', math_number: 'sense', math_arithmetic: 'sense', math_single: 'sense',
};

let assigned = false;
/** Gọi sau registerBlocks: mỗi khối vừa tạo ra thì nhận màu của nhóm. */
export function assignGroups(): void {
  if (assigned) return;
  assigned = true;
  for (const type of [...Object.keys(BLOCKS), ...BUILT_IN_BLOCKS] as BlockName[]) {
    const definition = Blockly.Blocks[type] as { init(this: Blockly.Block): void }, { init } = definition;
    definition.init = function (this: Blockly.Block) { init.call(this); this.setStyle(GROUP_OF[type]); };
  }
}

/** Bộ màu Blockly đọc từ biến CSS của nền đang dùng. */
export function blocklyTheme(): Blockly.Theme {
  const css = getComputedStyle(document.documentElement), read = (name: string): string => css.getPropertyValue(name).trim(), name = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  return Blockly.Theme.defineTheme(`mybirobot-${name}`, {
    name: `mybirobot-${name}`, base: Blockly.Themes.Zelos,
    blockStyles: Object.fromEntries(Object.entries(GROUPS).map(([group, variable]) => [group, { colourPrimary: read(variable) }])),
    componentStyles: { workspaceBackgroundColour: read('--surface'), flyoutBackgroundColour: read('--surface-raised'), flyoutForegroundColour: read('--text-muted'), flyoutOpacity: 1, scrollbarColour: read('--text-faint'), scrollbarOpacity: 0.5, insertionMarkerColour: read('--text'), insertionMarkerOpacity: 0.3 },
    fontStyle: { family: read('--font'), weight: '600', size: 12 },
  });
}
