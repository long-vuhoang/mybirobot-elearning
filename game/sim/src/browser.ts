/** Mở bộ mô phỏng trong trình duyệt. Chỉ dùng trong Worker có tên bắt đầu bằng simulation, vì MuJoCo cần quyền sinh mã. */
import './smallMemory.ts';
import loadMujoco from '@mujoco/mujoco';
import * as ort from 'onnxruntime-web/wasm';
import { Engine } from './engine.ts';

const ASSETS = import.meta.glob<string>('../assets/{robots,policies}/*', { eager: true, query: '?url', import: 'default' });

export async function openEngine(): Promise<Engine> {
  ort.env.wasm.numThreads = 1;
  return new Engine(await loadMujoco(), ort, async (path) => {
    const url = ASSETS[`../assets/${path}`], response = url ? await fetch(url) : null;
    if (!response?.ok) throw new Error(`Không tải được ${path}`);
    return new Uint8Array(await response.arrayBuffer());
  });
}
