import './style.css';
import { Blockly, buildToolbox, generateCode, registerBlocks, type BlockName } from 'blockly-bridge';
import { checkRun, LESSONS, type Lesson } from 'lessons';
import type { Faults, Scene } from 'mybirobot-sdk';
import { ProgramRunner, SimulationClient } from 'mybirobot-sdk/client';
import SimWorker from 'sim-core/worker?worker';
import StudentWorker from 'mybirobot-sdk/student-worker?worker';
import { Stage } from './stage.ts';

type PlayableLesson = Lesson & { play: NonNullable<Lesson['play']> };

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const playable = LESSONS.filter((lesson): lesson is PlayableLesson => lesson.play !== undefined);

const stage = new Stage($('view'));
const simulation = new SimulationClient(new SimWorker(), {
  onPose: (frame) => {
    stage.push(frame);
    $('time').textContent = `${frame.time.toFixed(1).replace('.', ',')} giây`;
  },
  onWarning: ({ message }) => say(message, 'hint'),
});
const programs = new ProgramRunner(simulation, () => new StudentWorker(), { onLog: (text) => say(text), onWarning: ({ message }) => say(message, 'hint') });

let lesson = playable[0]!;
let faults: Partial<Faults> = {};
let paused = false;

registerBlocks();
const workspace = Blockly.inject($('blocks'), { toolbox: buildToolbox([]), media: './blockly-media/', trashcan: true, zoom: { controls: true, startScale: 0.9 }, renderer: 'zelos' });
new ResizeObserver(() => Blockly.svgResize(workspace)).observe($('blocks'));
workspace.addChangeListener(() => { $('generated').querySelector('pre')!.textContent = generateCode(workspace); });

function say(text: string, kind: '' | 'success' | 'problem' | 'hint' = ''): void {
  const item = document.createElement('li');
  item.className = kind;
  item.textContent = text;
  $('messages').append(item);
  while ($('messages').childElementCount > 200) $('messages').firstElementChild!.remove();
  item.scrollIntoView({ block: 'nearest' });
}

type LabState = 'loading' | 'ready' | 'running';

function setState(state: LabState): void {
  $<HTMLButtonElement>('run').disabled = state !== 'ready';
  $<HTMLButtonElement>('reset').disabled = state !== 'ready';
  $<HTMLSelectElement>('lesson').disabled = state !== 'ready';
  $<HTMLButtonElement>('stop').disabled = state !== 'running';
  $<HTMLButtonElement>('pause').disabled = state !== 'running';
  for (const input of $('faults').querySelectorAll('input')) input.disabled = state !== 'ready';
}

const currentScene = (): Scene => ({ ...lesson.play.scene, ...(lesson.play.faultControls ? { faults: { ...lesson.play.scene.faults, ...faults } } : {}) });
const currentCode = (): string => (lesson.play.mode === 'code' ? $<HTMLTextAreaElement>('code').value : generateCode(workspace));

async function loadScene(): Promise<void> {
  $('loading').hidden = false;
  const scene = currentScene();
  const shapes = await simulation.load(scene);
  stage.show(scene, shapes);
  await simulation.reset();
  $('loading').hidden = true;
}

function showFaultControls(): void {
  faults = {};
  $('faults').replaceChildren(...(lesson.play.faultControls ?? []).map(({ fault, label, min, max, step, value }) => {
    const row = document.createElement('label');
    const input = Object.assign(document.createElement('input'), { type: 'range', min: String(min), max: String(max), step: String(step), value: String(value) });
    const shown = Object.assign(document.createElement('output'), { textContent: String(value) });
    input.addEventListener('input', () => { shown.textContent = input.value; faults = { ...faults, [fault]: Number(input.value) }; });
    input.addEventListener('change', () => void guarded(loadScene));
    row.append(label, input, shown);
    return row;
  }));
}

async function openLesson(next: PlayableLesson): Promise<void> {
  lesson = next;
  const usesCode = lesson.play.mode === 'code';
  $('how').textContent = lesson.how;
  $('blocks').hidden = usesCode;
  $('generated').hidden = usesCode;
  $('code').hidden = !usesCode;
  $<HTMLTextAreaElement>('code').value = lesson.play.starterCode ?? '';
  $('messages').replaceChildren();
  workspace.clear();
  if (!usesCode) {
    workspace.updateToolbox(buildToolbox((lesson.play.blocks ?? []) as BlockName[], lesson.play.scene.objects?.[0]?.name));
    Blockly.svgResize(workspace);
  }
  showFaultControls();
  await loadScene();
}

async function runProgram(): Promise<void> {
  const code = currentCode();
  $('messages').replaceChildren();
  if (code.trim() === '') { say('Chưa có khối lệnh nào. Hãy kéo một khối vào khung.', 'hint'); return; }
  setState('running');
  const report = await programs.run(code);
  const recording = await simulation.getRecording();
  if (report.error) {
    say(report.error.line ? `Dòng ${report.error.line}: ${report.error.message}` : report.error.message, report.error.code === 'STOPPED' ? 'hint' : 'problem');
    return;
  }
  const { passed, message } = checkRun(lesson.play.checks, { scene: lesson.play.scene, report, recording, code });
  say(passed ? `Đạt! ${message}` : message, passed ? 'success' : 'problem');
}

/** Mỗi lúc chỉ làm một việc: nút bị khóa cho tới khi việc trước xong. */
async function guarded(action: () => Promise<void>): Promise<void> {
  setState('loading');
  try { await action(); } catch (error) { say((error as Error).message, 'problem'); } finally { setPaused(false); setState('ready'); }
}

function setPaused(value: boolean): void {
  paused = value;
  $('pause').textContent = paused ? 'Chạy tiếp' : 'Tạm dừng';
}

$('run').addEventListener('click', () => void guarded(runProgram));
$('stop').addEventListener('click', () => programs.stop());
$('pause').addEventListener('click', () => { setPaused(!paused); void (paused ? simulation.pause() : simulation.resume()); });
$('reset').addEventListener('click', () => void guarded(async () => { await simulation.reset(); $('messages').replaceChildren(); }));
$('speed').addEventListener('change', () => void simulation.setSpeed(Number($<HTMLSelectElement>('speed').value)));
$('lesson').append(...playable.map((l) => new Option(`${l.level} · ${l.id} ${l.title}`, l.id)));
$('lesson').addEventListener('change', () => void guarded(() => openLesson(playable.find((l) => l.id === $<HTMLSelectElement>('lesson').value)!)));
addEventListener('pagehide', () => void simulation.dispose());

void guarded(async () => {
  await simulation.init();
  await simulation.setSpeed(2);
  await openLesson(lesson);
});

/** Dùng cho kiểm thử trên trình duyệt và để thử nhanh trong console. */
Object.assign(globalThis, { lab: { simulation, programs, workspace, Blockly, openLesson: (id: string) => openLesson(playable.find((l) => l.id === id)!) } });
