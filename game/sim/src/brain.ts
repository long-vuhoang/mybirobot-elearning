/** Chạy policy ONNX: ghép đầu vào từ những khung hình gần nhất, đổi đầu ra thành góc đặt cho các khớp. */
import type { InferenceSession, Tensor } from 'onnxruntime-web';
import type { Skill } from './skills.ts';
import type { World } from './world.ts';

/** Phần của onnxruntime-web cần dùng. Truyền từ ngoài vào vì Node và trình duyệt dùng hai bản khác nhau. */
export interface Ort {
  InferenceSession: { create(model: Uint8Array, options?: InferenceSession.SessionOptions): Promise<InferenceSession> };
  Tensor: new (type: 'float32', data: Float32Array, dims: readonly number[]) => Tensor;
}
/** Trả về góc đặt từ đầu vào đã ghép. */
export type Policy = (input: Float32Array) => Promise<Float32Array>;

export async function openPolicy(ort: Ort, model: Uint8Array): Promise<Policy> {
  const session = await ort.InferenceSession.create(model, { executionProviders: ['wasm'] }), [from] = session.inputNames, [to] = session.outputNames;
  return async (input) => (await session.run({ [from!]: new ort.Tensor('float32', input, [1, input.length]) }))[to!]!.data as Float32Array;
}

const SPIN_SCALE = 0.25, SPEED_SCALE = 0.05;

export class Brain {
  readonly #policy: Policy;
  readonly #skill: Skill;
  readonly #stand: readonly number[];
  /** Mỗi khung hình là năm nhóm số. Cũ đứng trước. */
  #frames: number[][][] = [];
  #action: number[];

  constructor(policy: Policy, skill: Skill, stand: readonly number[]) { this.#policy = policy; this.#skill = skill; this.#stand = stand; this.#action = stand.map(() => 0); }

  forget(): void { this.#frames = []; this.#action = this.#stand.map(() => 0); }

  /** Đầu vào của policy: xếp theo từng nhóm số rồi mới theo thời gian, lệnh đứng cuối. */
  observe(world: World, command: readonly number[]): Float32Array {
    if (command.length !== this.#skill.command) throw new Error(`Lệnh phải có ${this.#skill.command} số`);
    const { spin, gravity, joints, speeds } = world.sense();
    const frame = [spin.map((one) => one * SPIN_SCALE), gravity, joints.map((one, i) => one - this.#stand[i]!), speeds.map((one) => one * SPEED_SCALE), this.#action];
    // Lúc mới bắt đầu chưa có quá khứ thì coi như trước đó đứng y như vậy.
    this.#frames = this.#frames.length ? [...this.#frames.slice(1), frame] : Array.from({ length: this.#skill.history }, () => frame);
    return Float32Array.from([...frame.flatMap((_, group) => this.#frames.flatMap((one) => one[group]!)), ...command]);
  }

  /** Góc đặt cho 20 ms tiếp theo. */
  async think(world: World, command: readonly number[]): Promise<number[]> {
    this.#action = Array.from(await this.#policy(this.observe(world, command)));
    return this.#action.map((one, i) => this.#stand[i]! + this.#skill.actionScale * one);
  }
}
