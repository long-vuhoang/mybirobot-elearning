export type RobotKind = 'biped' | 'arms';
export type Arm = 'left' | 'right';
export type ArmChoice = Arm | 'both';

/** Mét. x tới trước, y sang trái, z lên trên. Robot tay: gốc nằm trên mặt bàn, ngay dưới thân robot. */
export interface Point { x: number; y: number; z: number }

export interface RobotState {
  robot: RobotKind;
  /** Đồng hồ mô phỏng (s). */
  time: number;
  /** Vị trí thân (m). */
  position: Point;
  /** Hướng thân (rad), dương là xoay trái. */
  heading: number;
  /** Độ nghiêng thân (rad), 0 là đứng thẳng. */
  tilt: number;
  velocity: { vx: number; vy: number; wz: number };
  fell: boolean;
  /** Góc khớp (rad) theo tên khớp dành cho học sinh. */
  joints: Record<string, number>;
  /** Chỉ có ở robot tay. */
  grippers: Record<Arm, { position: Point; closed: boolean; holding: boolean }> | null;
}

export interface GoalReading { x: number; y: number; distance: number; bearing: number }

export interface SceneObject {
  type: 'cube' | 'tray';
  name: string;
  /** Vị trí trên mặt bàn (m). */
  x: number;
  y: number;
  color?: string;
}

export interface Scene {
  robot: RobotKind;
  goal?: { x: number; y: number; radius: number };
  objects?: SceneObject[];
  /** Treo robot chân trên dây để tập từng khớp. */
  suspended?: boolean;
  faults?: Partial<Faults>;
}

/** Lỗi cố ý của robot chân. */
export interface Faults {
  delayMs: number;
  kpScale: number;
  torqueScale: number;
  extraMass: number;
  friction: number;
  /** Lệch gốc khớp (rad) theo tên khớp. */
  jointOffset: Record<string, number>;
  sensorNoise: number;
}

export interface CommandResult {
  time: number;
  /** Có ở lệnh kẹp: tay có đang giữ vật không. */
  holding?: boolean;
}

export interface Warning { code: 'CLAMPED' | 'FORGOT_AWAIT'; message: string }

export type ShapeType = 'box' | 'sphere' | 'capsule' | 'cylinder' | 'plane' | 'mesh';
export interface MeshData { vertices: Float32Array; indices: Uint32Array }
/** Hình khối để vẽ. `size` theo quy ước MuJoCo: nửa cạnh, bán kính, nửa chiều dài. */
export interface Shape { type: ShapeType; size: [number, number, number]; color: [number, number, number, number]; mesh?: MeshData }

/** Mỗi hình 7 số: x y z qw qx qy qz, theo thứ tự của `Shape[]`. */
export interface PoseFrame { time: number; poses: Float32Array }

export interface RecordingSample { time: number; x: number; y: number; heading: number; tilt: number; vx: number; vy: number; wz: number; commandVx: number; commandWz: number }

export interface RunReport { ok: boolean; error: { code: string; message: string; line?: number } | null; state: RobotState; objects: Record<string, Point> }
