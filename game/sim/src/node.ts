/** Mở bộ mô phỏng trong Node, cho kiểm thử và cho máy chấm sau này. */
import { readFile } from 'node:fs/promises';
import loadMujoco from '@mujoco/mujoco';
import * as ort from 'onnxruntime-web';
import { Engine } from './engine.ts';

export async function openEngine(): Promise<Engine> {
  ort.env.wasm.numThreads = 1;
  return new Engine(await loadMujoco(), ort, (path) => readFile(new URL(`../assets/${path}`, import.meta.url)));
}
