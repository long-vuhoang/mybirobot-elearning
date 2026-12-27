import * as Blockly from 'blockly/core';
import 'blockly/blocks';
import { javascriptGenerator, Order } from 'blockly/javascript';
import * as vietnamese from 'blockly/msg/vi';
import { BLOCKS, type BlockName, type BlockSpec, type RobotBlockName } from './blocks.ts';

export { BLOCKS, BUILT_IN_BLOCKS, type BlockName, type RobotBlockName } from './blocks.ts';

const BUILT_IN_DEFAULTS: Record<string, Record<string, number>> = { controls_repeat_ext: { TIMES: 4 }, logic_compare: { B: 30 }, math_arithmetic: { A: 1, B: 1 }, math_single: { NUM: 9 } };

let registered = false;

/** Đăng ký khối và bộ sinh code với Blockly. Gọi nhiều lần cũng không sao. */
export function registerBlocks(): void {
  if (registered) return;
  registered = true;
  Blockly.setLocale(vietnamese as unknown as Record<string, string>);
  for (const [type, spec] of Object.entries<BlockSpec>(BLOCKS)) {
    Blockly.common.defineBlocksWithJsonArray([{
      type, message0: spec.message, args0: spec.inputs, colour: spec.color, inputsInline: true,
      ...(spec.output ? { output: spec.output } : { previousStatement: null, nextStatement: null }),
    }]);
    javascriptGenerator.forBlock[type] = (block, generator) => {
      const code = spec.code({
        field: (name) => String(block.getFieldValue(name)),
        value: (name) => generator.valueToCode(block, name, Order.NONE) || '0',
      });
      return spec.output ? [code, Order.MULTIPLICATION] : `${code};\n`;
    };
  }
}

const shadow = (value: number) => ({ shadow: { type: 'math_number', fields: { NUM: value } } });

/** Hộp khối chỉ gồm những khối bài học cho phép. `object` là tên vật điền sẵn trong các khối về vật. */
export function buildToolbox(blocks: readonly BlockName[], object?: string): Blockly.utils.toolbox.ToolboxDefinition {
  return {
    kind: 'flyoutToolbox',
    contents: blocks.map((type) => {
      const spec = (BLOCKS as Record<string, BlockSpec>)[type];
      const namesObject = object !== undefined && spec?.inputs.some((input) => input.name === 'OBJECT');
      const defaults = spec?.defaults ?? BUILT_IN_DEFAULTS[type] ?? {};
      return { kind: 'block', type, ...(namesObject ? { fields: { OBJECT: object } } : {}), inputs: Object.fromEntries(Object.entries(defaults).map(([name, value]) => [name, shadow(value)])) };
    }),
  };
}

/** Code JavaScript mà học sinh thấy và chương trình chạy. Cùng một chuỗi. */
export function generateCode(workspace: Blockly.Workspace): string {
  return javascriptGenerator.workspaceToCode(workspace).trim();
}

/** Lệnh SDK mà một khối gọi tới. */
export const commandOf = (block: RobotBlockName): string | null => BLOCKS[block].command;

export { Blockly };
