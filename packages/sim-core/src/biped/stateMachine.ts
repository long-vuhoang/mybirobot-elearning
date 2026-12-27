export type RobotMode = 'idle' | 'zero' | 'stand' | 'walk';

/** Chế độ nào được phép vào từ chế độ nào, giống robot thật. */
const ALLOWED_FROM: Record<RobotMode, readonly RobotMode[]> = {
  idle: ['zero', 'stand'],
  zero: ['idle', 'stand'],
  stand: ['zero', 'walk'],
  walk: ['stand'],
};

export class ModeError extends Error {
  override name = 'ModeError';
}

export class StateMachine {
  #mode: RobotMode;

  constructor(initial: RobotMode = 'idle') {
    this.#mode = initial;
  }

  get mode(): RobotMode {
    return this.#mode;
  }

  canEnter(next: RobotMode): boolean {
    return ALLOWED_FROM[next].includes(this.#mode);
  }

  enter(next: RobotMode): void {
    if (!this.canEnter(next)) {
      throw new ModeError(`Không thể chuyển từ "${this.#mode}" sang "${next}". Phải đi qua: ${ALLOWED_FROM[next].join(' hoặc ')}.`);
    }
    this.#mode = next;
  }
}
