import { RobotError, type SceneObject } from 'mybirobot-sdk';

export const TABLE_TOP = 0.75;
const TABLE = { x: [0.1, 0.9], y: [-0.6, 0.6], thickness: 0.04, leg: 0.025, legInset: 0.05 } as const;
/** Cột đỡ thân robot. Đỉnh cột chạm đáy thân: thân đặt ở 1,10 m, đáy thấp hơn 3,15 cm. */
const COLUMN = { x: -0.038, top: 1.0685, halfWidth: 0.035, footHalfWidth: 0.17, plate: 0.012 } as const;
const MARKER = '<!--SCENE-->';
const TOUCHES_ALL = 'contype="4" conaffinity="7" condim="4" friction="0.8 0.01 0.001"';
const WORK_AREA = { x: [0.32, 0.4], y: [-0.28, 0.28] } as const;

interface ObjectShape { restHeight: number; defaultColor: string; xml: (color: string) => string }

const box = (size: string, pos: string, color: string, mass: number): string =>
  `<geom type="box" size="${size}" pos="${pos}" rgba="${color}" mass="${mass}" ${TOUCHES_ALL}/>`;

/** Kích thước lấy theo các env lift và lift_tray của mybimanual_isaac_lab. */
export const OBJECT_SHAPES: Record<SceneObject['type'], ObjectShape> = {
  cube: { restHeight: 0.024, defaultColor: '0.9 0.22 0.2 1', xml: (c) => box('.024 .024 .024', '0 0 0', c, 0.1) },
  tray: {
    restHeight: 0.005, defaultColor: '0.25 0.5 0.85 1',
    xml: (c) => box('.1 .156 .005', '0 0 0', c, 0.25) + box('.08 .004 .02', '0 .15 .025', c, 0.03) + box('.08 .004 .02', '0 -.15 .025', c, 0.03),
  },
};

const fixedBox = (name: string, size: readonly number[], pos: readonly number[], color: string): string =>
  `<geom name="${name}" type="box" size="${size.join(' ')}" pos="${pos.join(' ')}" rgba="${color}" ${TOUCHES_ALL}/>`;

function tableXml(): string {
  const { x: [x0, x1], y: [y0, y1], thickness, leg, legInset } = TABLE;
  const legHeight = TABLE_TOP - thickness;
  const top = fixedBox('table', [(x1 - x0) / 2, (y1 - y0) / 2, thickness / 2], [(x0 + x1) / 2, (y0 + y1) / 2, TABLE_TOP - thickness / 2], '0.76 0.64 0.48 1');
  const legs = [x0 + legInset, x1 - legInset].flatMap((x, i) => [y0 + legInset, y1 - legInset].map((y, j) =>
    fixedBox(`table_leg_${i}${j}`, [leg, leg, legHeight / 2], [x, y, legHeight / 2], '0.35 0.37 0.41 1')));
  return top + legs.join('');
}

function columnXml(): string {
  const { x, top, halfWidth, footHalfWidth, plate } = COLUMN;
  return fixedBox('column', [halfWidth, halfWidth, top / 2], [x, 0, top / 2], '0.42 0.45 0.50 1')
    + fixedBox('column_foot', [footHalfWidth, footHalfWidth, plate / 2], [x, 0, plate / 2], '0.30 0.32 0.36 1')
    + fixedBox('column_head', [halfWidth * 1.8, halfWidth * 1.6, plate / 2], [x, 0, top - plate / 2], '0.30 0.32 0.36 1');
}

function toRgba(color: string | undefined, fallback: string): string {
  if (color === undefined) return fallback;
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color);
  if (!hex) throw new RobotError('INVALID_VALUE', `Màu "${color}" phải có dạng #rrggbb.`);
  return [...hex.slice(1).map((part) => (parseInt(part, 16) / 255).toFixed(3)), '1'].join(' ');
}

function checkObject(object: SceneObject, names: Set<string>): void {
  if (!Object.hasOwn(OBJECT_SHAPES, object.type)) throw new RobotError('INVALID_VALUE', `Không có loại vật "${object.type}".`);
  if (!/^[a-z][a-z0-9_]*$/.test(object.name) || names.has(object.name)) throw new RobotError('INVALID_VALUE', `Tên vật "${object.name}" không hợp lệ hoặc bị trùng.`);
  for (const axis of ['x', 'y'] as const) {
    const [min, max] = WORK_AREA[axis];
    if (!Number.isFinite(object[axis]) || object[axis] < min || object[axis] > max) {
      throw new RobotError('INVALID_VALUE', `Vật "${object.name}": ${axis} phải từ ${min} đến ${max} m để tay với tới.`);
    }
  }
  names.add(object.name);
}

export function buildArmsXml(robotXml: string, objects: readonly SceneObject[]): string {
  if (!robotXml.includes(MARKER)) throw new Error('arms.xml thiếu vị trí chèn cảnh.');
  const names = new Set<string>();
  const bodies = objects.map((object) => {
    checkObject(object, names);
    const shape = OBJECT_SHAPES[object.type];
    return `<body name="object_${object.name}" pos="${object.x} ${object.y} ${TABLE_TOP + shape.restHeight}"><freejoint/>${shape.xml(toRgba(object.color, shape.defaultColor))}</body>`;
  });
  return robotXml.replace(MARKER, [tableXml(), columnXml(), ...bodies].join(''));
}
