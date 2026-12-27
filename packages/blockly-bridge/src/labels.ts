import type { RobotKind } from 'mybirobot-sdk';

export type Options = [string, string][];

export const ARM_LABELS: Options = [['trái', 'left'], ['phải', 'right']];
export const ARM_OR_BOTH_LABELS: Options = [...ARM_LABELS, ['cả hai', 'both']];

const LEG_PARTS: Options = [['hông (đá trước sau)', 'hip_pitch'], ['hông (dạng ra)', 'hip_roll'], ['hông (xoay)', 'hip_yaw'], ['gối', 'knee'], ['cổ chân', 'ankle']];
const ARM_PARTS: Options = [['vai (trước sau)', 'shoulder_pitch'], ['vai (dang ra)', 'shoulder_roll'], ['vai (xoay)', 'shoulder_yaw'], ['khuỷu', 'elbow'], ['cổ tay (gập)', 'wrist_pitch'], ['cổ tay (nghiêng)', 'wrist_roll'], ['cổ tay (xoay)', 'wrist_yaw']];

const bothSides = (parts: Options): Options => [['trái', 'left'], ['phải', 'right']].flatMap(([label, side]) => parts.map(([part, name]): [string, string] => [`${part} ${label}`, `${side}_${name}`]));

export const JOINT_LABELS: Record<RobotKind, Options> = { biped: bothSides(LEG_PARTS), arms: bothSides(ARM_PARTS) };
