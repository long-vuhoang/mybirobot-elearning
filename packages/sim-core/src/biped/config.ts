/** Phần cố định của robot MyBipedal. Mọi thứ phụ thuộc vào lần train nằm trong walk_policy.json. */

export const JOINT_NAMES = [
  'left_hip_pitch_joint', 'left_hip_roll_joint', 'left_hip_yaw_joint', 'left_knee_joint', 'left_ankle_pitch_joint',
  'right_hip_pitch_joint', 'right_hip_roll_joint', 'right_hip_yaw_joint', 'right_knee_joint', 'right_ankle_pitch_joint',
] as const;

export type JointName = (typeof JOINT_NAMES)[number];
export const JOINT_COUNT = JOINT_NAMES.length;

export const MYBIPEDAL = {
  /** Vòng điều khiển động cơ: 1000 lần mỗi giây. */
  controlDt: 0.001,
  /** Thời gian chuyển tư thế khi vào zero/stand (giây). */
  poseRampSeconds: 2,
  /** Coi là ngã khi thân thấp hơn mức này (m) hoặc nghiêng quá 60 độ. */
  fall: { minHeight: 0.22, minUprightness: 0.5 },
} as const;
