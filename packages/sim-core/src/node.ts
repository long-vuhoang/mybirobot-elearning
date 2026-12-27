import { readFile } from 'node:fs/promises';
import loadMujoco from '@mujoco/mujoco';
import * as ort from 'onnxruntime-web';
import { SimEngine } from './session.ts';

/** Nạp engine trong Node: kiểm thử và chấm lại bài ở máy chủ. */
export async function loadNodeEngine(): Promise<SimEngine> {
  const asset = (name: string): Promise<Buffer> => readFile(new URL(`../assets/${name}`, import.meta.url));
  ort.env.wasm.numThreads = 1;
  return SimEngine.create({ mujoco: await loadMujoco(), ort }, {
    bipedXml: (await asset('biped.xml')).toString('utf8'),
    armsXml: (await asset('arms.xml')).toString('utf8'),
    policy: {
      config: JSON.parse((await asset('walk_policy.json')).toString('utf8')),
      actor: new Uint8Array(await asset('walk_actor.onnx')),
      encoder: new Uint8Array(await asset('walk_encoder.onnx')),
    },
  });
}
