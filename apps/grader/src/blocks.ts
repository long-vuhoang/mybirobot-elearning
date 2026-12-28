/** Đọc các khối học sinh đã ghép thành code. Đóng gói bằng build.ts rồi mới dùng, xem lab3d.ts. */
import { Blockly, generateCode, registerBlocks } from 'blockly-bridge';

export interface BlockProgram { code: string; /** Số khối, không tính những ô số điền sẵn. Cùng cách đếm với web. */ count: number; types: string[] }

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
/** Ô số điền sẵn ("shadow") thì Blockly chỉ đọc được khi có trang web. Đổi thành khối thường: code sinh ra giống hệt.
 *  Có khối thật đặt đè lên thì ô điền sẵn nằm dưới, không có tác dụng gì. counted: khối này có do học sinh lấy ra không. */
function plain(node: unknown, counted: boolean, tally: { count: number }): unknown {
  if (!isRecord(node)) return node;
  if (counted) tally.count++;
  const joint = (link: unknown): unknown => (isRecord(link) ? (link.block !== undefined ? { block: plain(link.block, true, tally) } : { block: plain(link.shadow, false, tally) }) : link);
  return { ...node, ...(isRecord(node.inputs) && { inputs: Object.fromEntries(Object.entries(node.inputs).map(([name, link]) => [name, joint(link)])) }), ...(node.next !== undefined && { next: joint(node.next) }) };
}

/** Ném lỗi khi dữ liệu không phải là các khối. */
export function readBlocks(state: unknown): BlockProgram {
  registerBlocks();
  const workspace = new Blockly.Workspace(), tally = { count: 0 };
  try {
    const stacks = isRecord(state) && isRecord(state.blocks) ? state.blocks.blocks : undefined;
    // Chưa ghép khối nào thì Blockly lưu một object trống.
    if (stacks !== undefined) {
      if (!Array.isArray(stacks)) throw new TypeError('Không phải các khối.');
      Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: stacks.map((stack) => plain(stack, true, tally)) } }, workspace);
    }
    return { code: generateCode(workspace), count: tally.count, types: [...new Set(workspace.getAllBlocks(false).map(({ type }) => type))] };
  } finally { workspace.dispose(); }
}
