/** Chạy policy ONNX: ghép đầu vào từ những khung hình gần nhất, đổi đầu ra thành góc đặt cho các khớp. */
import type { InferenceSession, Tensor } from 'onnxruntime-web';
import type { GaitSkill, PlainSkill, Skill } from './skills.ts';
import { STEP_SECONDS, type World } from './world.ts';

/** Phần của onnxruntime-web cần dùng. Truyền từ ngoài vào vì Node và trình duyệt dùng hai bản khác nhau. */
export interface Ort {
  InferenceSession: { create(model: Uint8Array, options?: InferenceSession.SessionOptions): Promise<InferenceSession> };
  Tensor: new (type: 'float32', data: Float32Array, dims: readonly number[]) => Tensor;
}
/** Trả về góc đặt từ đầu vào đã ghép. */
export type Policy = (input: Float32Array) => Promise<Float32Array>;

export async function openPolicy(ort: Ort, model: Uint8Array): Promise<Policy> {
  const session = await ort.InferenceSession.create(model, { executionProviders: ['wasm'] }), [from] = session.inputNames, [to] = session.outputNames;
  // Có tệp nhận một hàng số, có tệp nhận bảng một hàng.
  const about = session.inputMetadata[0], flat = !!about?.isTensor && about.shape.length === 1;
  return async (input) => (await session.run({ [from!]: new ort.Tensor('float32', input, flat ? [input.length] : [1, input.length]) }))[to!]!.data as Float32Array;
}

const SPIN_SCALE = 0.25, SPEED_SCALE = 0.05;
export interface Brain {
  /** Quên quá khứ, gọi khi robot được đặt lại. */
  forget(): void;
  /** Góc đặt cho 20 ms tiếp theo. */
  think(world: World, command: readonly number[]): Promise<number[]>;
}

abstract class Memory implements Brain {
  readonly #skill: Skill;
  readonly #stand: readonly number[];
  /** Mỗi khung hình là vài nhóm số. Cũ đứng trước. */
  protected frames: number[][][] = [];
  #action: number[];

  constructor(skill: Skill, stand: readonly number[]) { this.#skill = skill; this.#stand = stand; this.#action = stand.map(() => 0); }
  forget(): void { this.frames = []; this.#action = this.#stand.map(() => 0); }
  async think(world: World, command: readonly number[]): Promise<number[]> {
    if (command.length !== this.#skill.command) throw new Error(`Lệnh phải có ${this.#skill.command} số`);
    const { spin, gravity, joints, speeds } = world.sense();
    const frame = [spin.map((one) => one * SPIN_SCALE), gravity, joints.map((one, i) => one - this.#stand[i]!), speeds.map((one) => one * SPEED_SCALE), this.#action, ...this.extra()];
    // Lúc mới bắt đầu chưa có quá khứ thì coi như trước đó đứng y như vậy.
    this.frames = this.frames.length ? [...this.frames.slice(1), frame] : Array.from({ length: this.#skill.history }, () => frame);
    this.#action = Array.from(await this.decide(command));
    return this.#action.map((one, i) => this.#stand[i]! + this.#skill.actionScale * one);
  }
  /** Những nhóm số mà riêng loại policy này cần thêm. */
  protected extra(): number[][] { return []; }
  protected abstract decide(command: readonly number[]): Promise<Float32Array>;
}

class PlainBrain extends Memory {
  readonly #policy: Policy;
  constructor(skill: PlainSkill, stand: readonly number[], [policy]: readonly Policy[]) { super(skill, stand); this.#policy = policy!; }
  /** Xếp theo từng nhóm số rồi mới theo thời gian, lệnh đứng cuối. */
  protected decide(command: readonly number[]): Promise<Float32Array> { return this.#policy(Float32Array.from([...this.frames[0]!.flatMap((_, group) => this.frames.flatMap((one) => one[group]!)), ...command])); }
}

class GaitBrain extends Memory {
  readonly #encoder: Policy;
  readonly #actor: Policy;
  readonly #gait: GaitSkill['gait'];
  #phase = 0;
  constructor(skill: GaitSkill, stand: readonly number[], [encoder, actor]: readonly Policy[]) { super(skill, stand); this.#encoder = encoder!; this.#actor = actor!; this.#gait = skill.gait; }
  override forget(): void { super.forget(); this.#phase = 0; }
  protected override extra(): number[][] {
    const { frequency, offset, duration, swingHeight } = this.#gait;
    this.#phase = (this.#phase + frequency * STEP_SECONDS) % 1;
    return [[Math.sin(2 * Math.PI * this.#phase), Math.cos(2 * Math.PI * this.#phase)], [frequency, offset, duration, swingHeight]];
  }
  /** Xếp theo thời gian rồi mới theo nhóm số, ngược với PlainBrain. Hai kho train xếp khác nhau. */
  protected async decide(command: readonly number[]): Promise<Float32Array> { const speed = await this.#encoder(Float32Array.from(this.frames.flat(2))); return this.#actor(Float32Array.from([...speed, ...this.frames.at(-1)!.flat(), ...command])); }
}

export const makeBrain = (skill: Skill, stand: readonly number[], policies: readonly Policy[]): Brain => (skill.brain === 'gait' ? new GaitBrain(skill, stand, policies) : new PlainBrain(skill, stand, policies));
