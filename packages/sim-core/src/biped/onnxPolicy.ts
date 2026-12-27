import type { InferenceSession, Tensor } from 'onnxruntime-web';
import { JOINT_COUNT } from './config.ts';
import { crc32, parsePolicyConfig, PolicyConfigError } from './policyConfig.ts';
import type { WalkPolicy } from './walk.ts';

/** Phần của onnxruntime-web mà SDK cần. Truyền vào từ ngoài để không khóa vào một bản build. */
export interface OrtModule {
  InferenceSession: { create(model: Uint8Array, options?: InferenceSession.SessionOptions): Promise<InferenceSession> };
  Tensor: new (type: 'float32', data: Float32Array, dims: readonly number[]) => Tensor;
}

export interface PolicyFiles {
  /** Nội dung walk_policy.json đã đọc thành đối tượng. */
  config: unknown;
  actor: Uint8Array;
  encoder: Uint8Array;
}

/** Nạp policy. Từ chối ngay nếu file ONNX và walk_policy.json không cùng một bộ. */
export async function loadOnnxPolicy(ort: OrtModule, files: PolicyFiles): Promise<WalkPolicy> {
  const config = parsePolicyConfig(files.config);
  for (const part of ['actor', 'encoder'] as const) {
    const actual = crc32(files[part]);
    if (actual !== config[part].crc32) {
      throw new PolicyConfigError(`${config[part].file} không khớp walk_policy.json (mã ${actual}, cần ${config[part].crc32}). Hãy chạy lại tools/import_policy.py.`);
    }
  }

  const options = { executionProviders: ['wasm'] };
  // Lần lượt, không song song: onnxruntime-web chỉ khởi tạo wasm một lần.
  const encoder = await ort.InferenceSession.create(files.encoder, options);
  const actor = await ort.InferenceSession.create(files.actor, options);

  const run = async (session: InferenceSession, input: Float32Array): Promise<Float32Array> => {
    const feeds = { [session.inputNames[0]!]: new ort.Tensor('float32', input, [input.length]) };
    const result = await session.run(feeds);
    return result[session.outputNames[0]!]!.data as Float32Array;
  };

  // Chạy thử một lần: sai kích thước thì báo ở đây, không phải lúc robot đang đi.
  const { observation, velocityEstimateSize } = config;
  const check = async (name: string, session: InferenceSession, inputSize: number, outputSize: number): Promise<void> => {
    const output = await run(session, new Float32Array(inputSize)).catch((cause: unknown) => {
      throw new PolicyConfigError(`Mạng ${name} không nhận đầu vào ${inputSize} số như walk_policy.json mô tả.`, { cause });
    });
    if (output.length !== outputSize) throw new PolicyConfigError(`Mạng ${name} trả về ${output.length} số, walk_policy.json cần ${outputSize}.`);
  };
  await check('encoder', encoder, observation.size * observation.historyLength, velocityEstimateSize);
  await check('actor', actor, velocityEstimateSize + observation.size + 3, JOINT_COUNT);

  return { config, estimateVelocity: (history) => run(encoder, history), act: (input) => run(actor, input) };
}
