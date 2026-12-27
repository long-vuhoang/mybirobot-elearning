import { JOINT_COUNT, JOINT_NAMES, type JointName } from './config.ts';

/** Số phần tử của từng thành phần mà policy có thể quan sát. */
export const OBSERVATION_TERMS = {
  angular_velocity: 3, projected_gravity: 3,
  joint_position: JOINT_COUNT, joint_velocity: JOINT_COUNT, last_action: JOINT_COUNT,
  gait_phase: 2, gait_command: 4,
} as const;
export type ObservationTerm = keyof typeof OBSERVATION_TERMS;

/**
 * Nội dung walk_policy.json: mọi giả định lúc train mà lúc chạy phải làm đúng y như vậy.
 * Tạo bằng tools/import_policy.py. Mảng khớp theo thứ tự `joints`.
 */
export interface PolicyConfig {
  formatVersion: 1;
  name: string;
  actor: { file: string; crc32: string };
  encoder: { file: string; crc32: string };
  policyHz: number;
  joints: JointName[];
  defaultPose: number[];
  /** Độ cứng "lò xo" của khớp (N·m/rad). */
  kp: number[];
  /** Giảm chấn của khớp (N·m·s/rad). */
  kd: number[];
  /** Mô-men tối đa của động cơ (N·m). */
  torqueLimit: number[];
  action: { scale: number; clip: number };
  observation: { terms: { name: ObservationTerm; scale: number }[]; size: number; clip: number; historyLength: number };
  velocityEstimateSize: number;
  gait: { frequency: number; offset: number; duration: number; swingHeight: number };
  lowPassCutoff: number;
  commandLimit: { vx: number; vy: number; wz: number };
}

export class PolicyConfigError extends Error {
  override name = 'PolicyConfigError';
}

const get = (root: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((value, key) => (value as Record<string, unknown> | null | undefined)?.[key], root);

/** Kiểm tra từng mục, báo đúng tên mục sai thay vì để robot ngã không rõ lý do. */
export function parsePolicyConfig(input: unknown): PolicyConfig {
  const fail = (message: string): never => { throw new PolicyConfigError(`walk_policy.json: ${message}`); };
  const version = get(input, 'formatVersion');
  if (version !== 1) fail(`formatVersion phải là 1, nhận được ${String(version)}.`);

  for (const path of ['name', 'actor.file', 'actor.crc32', 'encoder.file', 'encoder.crc32']) {
    if (typeof get(input, path) !== 'string') fail(`thiếu "${path}".`);
  }
  const positive = [
    'policyHz', 'action.scale', 'action.clip', 'observation.size', 'observation.clip', 'observation.historyLength',
    'velocityEstimateSize', 'gait.frequency', 'gait.duration', 'lowPassCutoff', 'commandLimit.vx', 'commandLimit.vy', 'commandLimit.wz',
  ];
  for (const path of [...positive, 'gait.offset', 'gait.swingHeight']) {
    const value = get(input, path);
    if (typeof value !== 'number' || !Number.isFinite(value)) fail(`"${path}" phải là số.`);
    if (positive.includes(path) && (value as number) <= 0) fail(`"${path}" phải lớn hơn 0.`);
  }
  for (const path of ['observation.size', 'observation.historyLength', 'velocityEstimateSize']) {
    if (!Number.isInteger(get(input, path))) fail(`"${path}" phải là số nguyên.`);
  }

  const joints = get(input, 'joints');
  const sameJoints = Array.isArray(joints) && joints.length === JOINT_COUNT && JOINT_NAMES.every((name) => joints.includes(name));
  if (!sameJoints) fail(`"joints" phải có đủ ${JOINT_COUNT} khớp của MyBipedal, mỗi khớp một lần.`);
  for (const path of ['defaultPose', 'kp', 'kd', 'torqueLimit']) {
    const values = get(input, path);
    if (!Array.isArray(values) || values.length !== JOINT_COUNT || !values.every(Number.isFinite)) {
      fail(`"${path}" phải có đúng ${JOINT_COUNT} số.`);
    }
  }

  const terms = get(input, 'observation.terms');
  if (!Array.isArray(terms)) fail('thiếu "observation.terms".');
  let size = 0;
  for (const term of terms as { name: string; scale: unknown }[]) {
    if (!Object.hasOwn(OBSERVATION_TERMS, term?.name)) fail(`SDK không biết thành phần quan sát "${term?.name}".`);
    if (typeof term.scale !== 'number' || !Number.isFinite(term.scale)) fail(`thành phần "${term.name}" thiếu "scale".`);
    size += OBSERVATION_TERMS[term.name as ObservationTerm];
  }
  const config = input as PolicyConfig;
  if (size !== config.observation.size) fail(`các thành phần quan sát cộng lại là ${size} số, nhưng "observation.size" ghi ${config.observation.size}.`);
  if (1000 % config.policyHz !== 0) fail('"policyHz" phải là ước của 1000.');
  return structuredClone(config);
}

/** CRC-32 chuẩn (giống zlib). Chỉ để phát hiện nhầm file, không phải bảo mật. */
export function crc32(data: Uint8Array): string {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
}
