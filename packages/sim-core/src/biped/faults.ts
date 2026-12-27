import { JOINT_LIMITS, RobotError, type Faults } from 'mybirobot-sdk';

export const NO_FAULTS: Readonly<Faults> = { delayMs: 0, kpScale: 1, torqueScale: 1, extraMass: 0, friction: 1, jointOffset: {}, sensorNoise: 0 };

const RANGES: Record<Exclude<keyof Faults, 'jointOffset'>, readonly [number, number]> = {
  delayMs: [0, 200], kpScale: [0, 5], torqueScale: [0, 5], extraMass: [0, 10], friction: [0.01, 5], sensorNoise: [0, 20],
};

export function resolveFaults(input: Partial<Faults> = {}): Faults {
  for (const key of Object.keys(input)) {
    if (!Object.hasOwn(NO_FAULTS, key)) throw new RobotError('INVALID_VALUE', `Không có lỗi cố ý nào tên "${key}".`);
  }
  const faults = { ...NO_FAULTS, ...input };
  for (const [key, [min, max]] of Object.entries(RANGES)) {
    const value = faults[key as keyof typeof RANGES];
    if (!Number.isFinite(value) || value < min || value > max) throw new RobotError('INVALID_VALUE', `${key} phải là số từ ${min} đến ${max}.`);
  }
  for (const [joint, offset] of Object.entries(faults.jointOffset)) {
    if (!Object.hasOwn(JOINT_LIMITS.biped, joint)) throw new RobotError('INVALID_VALUE', `Robot chân không có khớp "${joint}".`);
    if (!Number.isFinite(offset)) throw new RobotError('INVALID_VALUE', `Độ lệch của khớp ${joint} phải là số.`);
  }
  return faults;
}
