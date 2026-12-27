import loadMujoco from '@mujoco/mujoco';
import * as ort from 'onnxruntime-web/wasm';
import { RobotError, type SimMessage, type SimRequestMessage, type SimResponses } from 'mybirobot-sdk';
import { Pacer } from './pacer.ts';
import { SimEngine, type SimSession } from './session.ts';

const MIN_POSE_INTERVAL_MS = 15;
const ASSETS = {
  bipedXml: new URL('../assets/biped.xml', import.meta.url),
  armsXml: new URL('../assets/arms.xml', import.meta.url),
  policy: new URL('../assets/walk_policy.json', import.meta.url),
  actor: new URL('../assets/walk_actor.onnx', import.meta.url),
  encoder: new URL('../assets/walk_encoder.onnx', import.meta.url),
};

const scope = globalThis as unknown as { onmessage: ((event: MessageEvent<SimRequestMessage>) => void) | null; postMessage(message: SimMessage, transfer?: Transferable[]): void };
const pacer = new Pacer();
let engine: SimEngine | null = null;
let session: SimSession | null = null;
let lastPoseAt = 0;

async function download(url: URL): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new RobotError('LOAD_FAILED', `Không tải được ${url.pathname} (mã ${response.status}).`);
  return response;
}

async function createEngine(): Promise<SimEngine> {
  ort.env.wasm.numThreads = 1;
  const [mujoco, bipedXml, armsXml, config, actor, encoder] = await Promise.all([
    loadMujoco(),
    download(ASSETS.bipedXml).then((r) => r.text()),
    download(ASSETS.armsXml).then((r) => r.text()),
    download(ASSETS.policy).then((r) => r.json() as Promise<unknown>),
    download(ASSETS.actor).then((r) => r.arrayBuffer()),
    download(ASSETS.encoder).then((r) => r.arrayBuffer()),
  ]);
  return SimEngine.create({ mujoco, ort }, { bipedXml, armsXml, policy: { config, actor: new Uint8Array(actor), encoder: new Uint8Array(encoder) } });
}

function requireSession(): SimSession {
  if (!session) throw new RobotError('NOT_READY', 'Chưa có cảnh nào. Hãy gọi init() rồi load() trước.');
  return session;
}

function sendPose(): void {
  if (!session) return;
  lastPoseAt = performance.now();
  const poses = session.readPoses();
  scope.postMessage({ kind: 'pose', time: session.time, poses }, [poses.buffer]);
}

async function closeSession(): Promise<void> {
  pacer.resume();
  await session?.dispose();
  session = null;
}

async function handle(request: SimRequestMessage): Promise<SimResponses[SimRequestMessage['op']]> {
  switch (request.op) {
    case 'init':
      engine ??= await createEngine();
      return null;
    case 'load':
      if (!engine) throw new RobotError('NOT_READY', 'Hãy gọi init() trước khi load().');
      await closeSession();
      session = engine.createSession(request.scene, {
        pace: (time) => pacer.waitUntil(time),
        onTick: () => { if (performance.now() - lastPoseAt >= MIN_POSE_INTERVAL_MS) sendPose(); },
        onWarning: (warning) => scope.postMessage({ kind: 'warning', warning }),
      });
      sendPose();
      return { shapes: session.shapes };
    case 'reset': {
      const current = requireSession();
      const done = current.reset(request.seed);
      pacer.resume();
      await done;
      sendPose();
      return null;
    }
    case 'execute':
      try {
        return await requireSession().execute(request.name, request.args);
      } finally {
        sendPose();
      }
    case 'cancel': {
      const cancelled = requireSession().cancel();
      pacer.resume();
      await cancelled;
      return null;
    }
    case 'pause': pacer.pause(); return null;
    case 'resume': pacer.resume(); return null;
    case 'setSpeed':
      if (!Number.isFinite(request.speed) || request.speed < 0.1 || request.speed > 20) throw new RobotError('INVALID_VALUE', 'Tốc độ phải từ 0,1 đến 20.');
      pacer.speed = request.speed;
      return null;
    case 'getReport': return requireSession().report();
    case 'getRecording': return [...requireSession().recording];
    case 'dispose': await closeSession(); return null;
  }
}

scope.onmessage = ({ data }) => {
  handle(data).then(
    (value) => scope.postMessage({ kind: 'reply', id: data.id, value }),
    (error: unknown) => scope.postMessage({ kind: 'failure', id: data.id, error: RobotError.from(error, 'LOAD_FAILED').toData() }),
  );
};
