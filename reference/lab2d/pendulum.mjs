/**
 * Con lắc 2D: môi trường và Q-learning dạng bảng, chạy trên CPU của trình duyệt.
 * Vật lý theo Gymnasium Pendulum-v1. Không phụ thuộc thư viện nào, không dùng DOM.
 * sin và cos tự viết bằng cộng, nhân, chia để mọi trình duyệt và máy chủ ra cùng kết quả với cùng seed.
 * Vì vậy không thay bằng Math.sin, Math.cos, Math.exp hay Math.pow trong phần học.
 */
export const DT = 0.05, MAX_SPEED = 8, MAX_TORQUE = 2, EPISODES = 3000, EPISODES_PER_CHUNK = 100;
const PI = Math.PI, ANGLE_BINS = 48, SPEED_BINS = 41, ACTIONS = [-2, -1, 0, 1, 2], NA = ACTIONS.length;

const sinTaylor = (x) => { const z = x * x; return x * (1 - z / 6 * (1 - z / 20 * (1 - z / 42 * (1 - z / 72 * (1 - z / 110 * (1 - z / 156)))))); };
export const sin = (x) => x > PI / 2 ? sinTaylor(PI - x) : x < -PI / 2 ? sinTaylor(-PI - x) : sinTaylor(x);
export const cos = (x) => sinTaylor(PI / 2 - Math.abs(x));
export const wrap = (a) => { a = (a + PI) % (2 * PI); if (a < 0) a += 2 * PI; return a - PI; };
/** Bộ sinh số ngẫu nhiên có seed (mulberry32). */
const random = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** Một bước vật lý. angle = 0 là đứng thẳng ở đỉnh, đơn vị rad. torque tính bằng N·m. */
export const step = (angle, speed, torque) => {
  const v = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, speed + (15 * sin(angle) + 3 * torque) * DT));
  return [wrap(angle + v * DT), v];
};

const cellOf = (angle, speed) => {
  let i = Math.round((angle + PI) / (2 * PI) * ANGLE_BINS); if (i >= ANGLE_BINS) i = 0;
  const x = Math.max(-1, Math.min(1, speed / MAX_SPEED)); // lưới tốc độ dày hơn ở gần 0
  return (Math.round((Math.sign(x) * Math.sqrt(Math.abs(x)) + 1) / 2 * (SPEED_BINS - 1)) * ANGLE_BINS + i) * NA;
};

/** Phần thưởng ba trọng số cho lớp 5 và THCS. up trong [0,1], spin trong [-1,1], force trong [0,1]. */
export const weightedReward = ({ up, spin, force }) => (angle, speed, torque) =>
  up * (1 + cos(angle)) * (1 + cos(angle)) / 4 + spin * speed * speed / 64 - force * torque * torque / 4;

/** Ba thẻ phần thưởng của lớp 5. */
export const CARDS = [
  { id: 'spin', label: 'Quay thật nhanh', weights: { up: 0, spin: 1, force: 0 } },
  { id: 'still', label: 'Nằm yên', weights: { up: 0, spin: -1, force: 1 } },
  { id: 'up', label: 'Hướng lên trên', weights: { up: 1, spin: 0, force: 0 } },
];

export class Learner {
  constructor(reward, seed) {
    this.reward = reward; this.random = random(seed); this.q = new Float32Array(ANGLE_BINS * SPEED_BINS * NA);
    this.episodes = 0; this.explore = 1; this.rate = 1; this.top = null;
  }
  best(cell) { let b = 0, v = this.q[cell]; for (let a = 1; a < NA; a++) if (this.q[cell + a] > v) { v = this.q[cell + a]; b = a; } return b; }
  episode() {
    const { q, random: r } = this;
    let t = r() * 2 * PI - PI, w = (r() * 2 - 1) * (r() < 0.5 ? 1 : MAX_SPEED);
    const eps = Math.max(0.05, 0.6 * this.explore), alpha = Math.max(0.08, 0.5 * this.rate);
    this.explore *= 0.99966672; this.rate *= 0.99983335;
    let c = cellOf(t, w), a = r() < eps ? r() * NA | 0 : this.best(c);
    for (let k = 0; k < 200; k++) {
      let R = 0, G = 1, n = 0, c2 = c;
      do { const u = ACTIONS[a]; R += G * this.reward(t, w, u); [t, w] = step(t, w, u); G *= 0.985; c2 = cellOf(t, w); n++; } while (c2 === c && n < 4);
      const b = this.best(c2);
      q[c + a] += alpha * (R + G * q[c2 + b] - q[c + a]);
      c = c2; a = r() < eps ? r() * NA | 0 : b;
    }
    this.episodes++;
  }
  /** Chạy bằng bảng Q hiện tại, không thử ngẫu nhiên. Trả về 200 mẫu [góc, tốc độ, mô-men], tức 10 giây. */
  run(angle0, steps = 200) {
    const out = []; let t = angle0, w = 0;
    for (let i = 0; i < steps; i++) { const u = ACTIONS[this.best(cellOf(t, w))]; out.push([t, w, u]); [t, w] = step(t, w, u); }
    return out;
  }
  /** 10 lần thử từ gần đáy. Đứng vững: 2 giây cuối luôn lệch đỉnh dưới 0,3 rad. */
  test() {
    return Array.from({ length: 10 }, (_, i) => { const path = this.run(PI - 0.5 + i * 0.1); return { stood: path.slice(160).every((s) => Math.abs(s[0]) < 0.3), path }; });
  }
  /** Gọi sau mỗi EPISODES_PER_CHUNK lượt: ghi điểm lên đường cong học và giữ bảng Q tốt nhất. */
  checkpoint() { const wins = this.test().filter((r) => r.stood).length; if (!this.top || wins >= this.top.wins) this.top = { wins, q: this.q.slice() }; return wins; }
  finish() { this.q = this.top.q; }
}

/** Huấn luyện trọn vẹn cho một seed. Trong web, gọi từng khối trong Worker để vẽ đường cong học. */
export function train(reward, seed) {
  const learner = new Learner(reward, seed), curve = [];
  while (learner.episodes < EPISODES) { for (let e = 0; e < EPISODES_PER_CHUNK; e++) learner.episode(); curve.push(learner.checkpoint()); }
  learner.finish();
  const trials = learner.test(); let torque = 0, n = 0;
  for (const { path } of trials) for (const s of path) { torque += Math.abs(s[2]); n++; }
  return { wins: trials.filter((r) => r.stood).length, meanTorque: torque / n, curve, trials };
}

/** Sao của bài con lắc. Với nhiều seed: lấy số lần đứng vững thấp nhất và mô-men trung bình của seed đầu. */
export function starsOf(results) {
  const wins = Math.min(...results.map((r) => r.wins)), torque = results[0].meanTorque;
  return wins < 5 ? 0 : wins < 8 ? 1 : torque > 0.9 ? 2 : 3;
}
