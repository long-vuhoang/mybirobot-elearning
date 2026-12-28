/** Nối MuJoCo với policy: mở một kỹ năng trong một cảnh rồi cho chạy từng 20 ms. */
import type { MainModule } from '@mujoco/mujoco';
import { type Brain, makeBrain, openPolicy, type Ort, type Policy } from './brain.ts';
import { ROBOTS, type RobotSpec } from './robots.ts';
import { SKILLS, type Skill, type SkillId } from './skills.ts';
import { type Box, type Start, World } from './world.ts';

/** Đọc một tệp trong assets, ví dụ "robots/biped.xml". */
export type ReadAsset = (path: string) => Promise<Uint8Array>;

/** Một robot đang chơi. */
export class Player {
  readonly world: World;
  readonly brain: Brain;
  constructor(world: World, brain: Brain) { this.world = world; this.brain = brain; }
  reset(start: Start): void { this.world.reset(start); this.brain.forget(); }
  async step(command: readonly number[]): Promise<void> { this.world.step(await this.brain.think(this.world, command)); }
  dispose(): void { this.world.dispose(); }
}

export class Engine {
  readonly #mujoco: MainModule;
  readonly #ort: Ort;
  readonly #read: ReadAsset;
  readonly #policies = new Map<string, Promise<Policy>>();
  /** onnxruntime-web chỉ khởi tạo được một lần, nên các policy phải mở lần lượt. */
  #opening: Promise<unknown> = Promise.resolve();

  constructor(mujoco: MainModule, ort: Ort, read: ReadAsset) { this.#mujoco = mujoco; this.#ort = ort; this.#read = read; }

  policy(file: string): Promise<Policy> {
    let job = this.#policies.get(file);
    if (!job) {
      const before = this.#opening.catch(() => undefined);
      job = this.#read(`policies/${file}`).then(async (model) => { await before; return openPolicy(this.#ort, model); });
      this.#opening = job;
      this.#policies.set(file, job);
      // Tải hỏng thì quên đi, để lần sau tải lại.
      job.catch(() => this.#policies.delete(file));
    }
    return job;
  }

  /** boxes: các bục thay cho mặt sàn. */
  async play(id: SkillId, boxes?: readonly Box[]): Promise<Player> {
    const skill: Skill = SKILLS[id], robot: RobotSpec = ROBOTS[skill.robot], outfit = robot.outfits[skill.outfit]!;
    const [xml, ...policies] = await Promise.all([this.#read(`robots/${outfit.model}`), ...skill.policies.map((file) => this.policy(file))]);
    return new Player(new World(this.#mujoco, robot, outfit, new TextDecoder().decode(xml), boxes), makeBrain(skill, robot.stand, policies));
  }
}
