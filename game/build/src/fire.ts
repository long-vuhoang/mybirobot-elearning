/** Lửa và khói sau khi nổ. Mỗi đốm là một tấm ảnh mờ luôn quay mặt về người xem, dùng lại vòng tròn nên không tạo thêm gì lúc đang cháy. */
import * as THREE from 'three';

interface Speck { sprite: THREE.Sprite; smoke: boolean; age: number; life: number; from: THREE.Vector3; drift: THREE.Vector3; size: number; /** Lứa đầu sau khi bén lửa. */ first: boolean }
const FLAMES = 58, SMOKES = 130;
/** Khối lửa rộng chừng này quanh thân, mét. */
const WIDE = 0.085;
const YOUNG = new THREE.Color(0xffe27a), HOT = new THREE.Color(0xff7a1a), OLD = new THREE.Color(0xb3200a), SOOT = new THREE.Color(0x26282b), HAZE = new THREE.Color(0x8d9297);

/** Đốm tròn mờ dần ra mép. rough: mép lồi lõm như cụm khói. */
function blob(rough: boolean): THREE.CanvasTexture {
  const paper = document.createElement('canvas'), pen = paper.getContext('2d')!;
  paper.width = paper.height = 128;
  for (let i = 0; i < (rough ? 9 : 1); i++) {
    const round = i * 2.4, x = 64 + (i ? 22 * Math.cos(round) : 0), y = 64 + (i ? 22 * Math.sin(round) : 0), wide = rough ? 36 : 62, soft = pen.createRadialGradient(x, y, 0, x, y, wide);
    soft.addColorStop(0, `rgb(255 255 255 / ${rough ? 0.5 : 1})`);
    soft.addColorStop(rough ? 0.5 : 0.35, `rgb(255 255 255 / ${rough ? 0.26 : 0.75})`);
    soft.addColorStop(1, 'rgb(255 255 255 / 0)');
    pen.fillStyle = soft;
    pen.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(paper);
}

export class Fire {
  readonly root = new THREE.Group();
  /** Ánh lửa hắt lên thân robot. Có sẵn từ đầu với cường độ 0, vì thêm đèn giữa chừng thì mọi chất liệu phải dịch lại và khung hình khựng. */
  readonly #glow = new THREE.PointLight(0xff8a2a, 0, 1.6, 1.6);
  readonly #maps = [blob(false), blob(true)] as const;
  readonly #specks: Speck[];
  #burning = false;
  #clock = 0;

  constructor() {
    this.#specks = Array.from({ length: FLAMES + SMOKES }, (_, i): Speck => {
      const smoke = i >= FLAMES, sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.#maps[smoke ? 1 : 0], transparent: true, depthWrite: false, opacity: 0 }));
      // Khói vẽ trước, lửa vẽ đè lên, nếu không thì khói che mất lửa.
      sprite.renderOrder = smoke ? 2 : 3;
      this.root.add(sprite);
      return { sprite, smoke, age: 1, life: 1, from: new THREE.Vector3(), drift: new THREE.Vector3(), size: 0, first: false };
    });
    this.root.add(this.#glow);
  }
  get alive(): boolean { return this.#burning || this.#specks.some(({ age }) => age < 1); }
  light(): void {
    this.#burning = true;
    // Lứa đầu so le lúc ra và sống ngắn dài khác nhau, để cột khói liền mạch chứ không phụt từng đợt.
    this.#specks.forEach((one, i) => { one.age = 1 + ((i * 7) % 29) / 29; one.first = true; });
  }
  /** Thôi cháy. Những đốm đang bay tan nốt. now: dập ngay. */
  douse(now = false): void { this.#burning = false; if (now) for (const one of this.#specks) { one.age = 1; one.sprite.visible = false; } if (now) this.#glow.intensity = 0; }

  /** heart: giữa thân robot lúc này. seconds: từ khung hình trước tới giờ. */
  step(heart: THREE.Vector3, seconds: number): void {
    this.#clock += seconds;
    for (const one of this.#specks) {
      const { sprite, smoke } = one;
      // Tuổi quá 1 là đang chờ tới lượt.
      if (one.age >= 1) { if (one.age > 1 && this.#burning) { one.age -= seconds * 1.6; if (one.age >= 1) { sprite.visible = false; continue; } } if (!this.#burning) { sprite.visible = false; continue; } this.#spawn(one, heart); }
      one.age += seconds / one.life;
      if (one.age >= 1) { one.age = 1; sprite.visible = false; continue; }
      const { age, from, drift, size } = one, { material } = sprite, sway = Math.sin(this.#clock * (smoke ? 1.3 : 7) + size * 90) * (smoke ? 0.03 : 0.012) * age;
      sprite.visible = true;
      sprite.position.copy(from).addScaledVector(drift, age).add(new THREE.Vector3(sway, sway, 0));
      if (smoke) { sprite.scale.setScalar(size * (0.6 + 2.6 * age)); material.color.lerpColors(SOOT, HAZE, age); material.opacity = 0.9 * Math.min(1, age * 7) * (1 - age) ** 1.1; material.rotation = size * 60 + age * 1.4; }
      else { sprite.scale.set(size * (1 - 0.55 * age), size * (1.5 - 0.5 * age), 1); material.color.copy(YOUNG).lerp(HOT, Math.min(1, age * 2.2)).lerp(OLD, Math.max(0, age * 1.8 - 0.8)); material.opacity = 0.95 * Math.min(1, age * 9) * (1 - age) ** 0.7; }
    }
    this.#glow.position.copy(heart).add(new THREE.Vector3(0.1, -0.12, 0.12));
    const want = this.#burning ? 0.7 + 0.25 * Math.sin(this.#clock * 23) * Math.sin(this.#clock * 9.7) : 0;
    this.#glow.intensity += (want - this.#glow.intensity) * Math.min(1, seconds * 9);
  }
  dispose(): void { for (const { sprite } of this.#specks) sprite.material.dispose(); for (const map of this.#maps) map.dispose(); this.#glow.dispose(); }

  #spawn(one: Speck, heart: THREE.Vector3): void {
    const round = Math.random() * 2 * Math.PI, far = Math.sqrt(Math.random()) * WIDE;
    one.age = 0;
    if (one.smoke) { one.life = 2.1 + Math.random() * 1.5; one.size = 0.085 + Math.random() * 0.07; one.from.set(heart.x + far * Math.cos(round) * 0.7, heart.y + far * Math.sin(round) * 0.7, heart.z + 0.11 + Math.random() * 0.05); one.drift.set((Math.random() - 0.35) * 0.2, (Math.random() - 0.5) * 0.18, 0.55 + Math.random() * 0.35); }
    else { one.life = 0.42 + Math.random() * 0.5; one.size = 0.06 + Math.random() * 0.075; one.from.set(heart.x + far * Math.cos(round), heart.y + far * Math.sin(round), heart.z + 0.02 + Math.random() * 0.06); one.drift.set((Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.05, 0.16 + Math.random() * 0.18); }
    if (one.first) { one.life *= 0.3 + 0.7 * Math.random(); one.first = false; }
  }
}
