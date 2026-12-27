import { COMMANDS, JOINT_LIMITS, type Command, type CommandArgs, type CommandName, type NumberParam, type Param } from './commands.ts';
import { RobotError } from './errors.ts';
import type { RobotKind, Warning } from './types.ts';

export interface ValidatedCommand { command: Command; warnings: Warning[] }

const show = (value: number): string => String(Math.round(value * 1000) / 1000).replace('.', ',');

function requireFinite(label: string, value: unknown): number {
  if (typeof value !== 'number') throw new RobotError('INVALID_VALUE', `${label} phải là số, bạn đưa vào "${String(value)}".`);
  if (!Number.isFinite(value)) throw new RobotError('INVALID_VALUE', `${label} không phải số hợp lệ (${value}). Hãy kiểm tra phép chia cho 0 hoặc biến chưa có giá trị.`);
  return value;
}

function clampWithWarning(label: string, unit: string, value: number, min: number, max: number, warnings: Warning[]): number {
  if (value >= min && value <= max) return value;
  const used = Math.min(max, Math.max(min, value));
  warnings.push({ code: 'CLAMPED', message: `${label} = ${show(value)} vượt giới hạn, robot dùng ${show(used)} ${unit}.` });
  return used;
}

function validateNumber(label: string, spec: NumberParam, value: unknown, warnings: Warning[]): number {
  const number = requireFinite(label, value);
  if (spec.outOfRange === 'clamp') return clampWithWarning(label, spec.unit, number, spec.min, spec.max, warnings);
  if (number < spec.min || number > spec.max) {
    throw new RobotError('INVALID_VALUE', `${label} phải từ ${show(spec.min)} đến ${show(spec.max)} ${spec.unit}, bạn đưa vào ${show(number)}.`);
  }
  return number;
}

function validateJointAngle(robot: RobotKind, joint: string, value: unknown, warnings: Warning[]): number {
  const limits = Object.hasOwn(JOINT_LIMITS[robot], joint) ? JOINT_LIMITS[robot][joint] : undefined;
  if (!limits) throw new RobotError('INVALID_VALUE', `Robot này không có khớp "${joint}". Các khớp: ${Object.keys(JOINT_LIMITS[robot]).join(', ')}.`);
  return clampWithWarning(`Góc khớp ${joint}`, 'rad', requireFinite(`Góc khớp ${joint}`, value), limits[0], limits[1], warnings);
}

function validatePose(robot: RobotKind, value: unknown, warnings: Warning[]): Record<string, number> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new RobotError('INVALID_VALUE', 'Tư thế phải có dạng { tên_khớp: góc }.');
  return Object.fromEntries(Object.entries(value).map(([joint, angle]) => [joint, validateJointAngle(robot, joint, angle, warnings)]));
}

function validateParam(label: string, spec: Param, value: unknown, args: Record<string, unknown>, robot: RobotKind, warnings: Warning[]): number | string | Record<string, number> {
  switch (spec.kind) {
    case 'number': return validateNumber(label, spec, value, warnings);
    case 'jointAngle': return validateJointAngle(robot, String(args['joint']), value, warnings);
    case 'pose': return validatePose(robot, value, warnings);
    case 'choice':
      if (typeof value !== 'string' || !spec.options.includes(value)) throw new RobotError('INVALID_VALUE', `${label} phải là một trong: ${spec.options.join(', ')}.`);
      return value;
    case 'text':
      if (typeof value !== 'string' || value === '') throw new RobotError('INVALID_VALUE', `${label} phải là tên, ví dụ "cube".`);
      return value;
  }
}

/** Mọi lệnh đều qua đây trước khi tới robot. Sai kiểu hoặc NaN thì từ chối; vượt giới hạn thì theo `outOfRange`. */
export function validateCommand(robot: RobotKind, name: string, args: Record<string, unknown>): ValidatedCommand {
  if (!Object.hasOwn(COMMANDS, name)) throw new RobotError('UNKNOWN_COMMAND', `Không có lệnh "${name}".`);
  const commandName = name as CommandName;
  const spec = COMMANDS[commandName];
  if (!(spec.robots as readonly RobotKind[]).includes(robot)) {
    throw new RobotError('WRONG_ROBOT', `Lệnh "${name}" không dùng được cho robot ${robot === 'arms' ? 'tay' : 'chân'}.`);
  }
  const warnings: Warning[] = [];
  const valid: CommandArgs = {};
  for (const [key, param] of Object.entries<Param>(spec.params)) {
    const value = args[key] ?? ('default' in param ? param.default : undefined);
    valid[key] = validateParam(`${name}: ${key}`, param, value, args, robot, warnings);
  }
  return { command: { name: commandName, args: valid }, warnings };
}
