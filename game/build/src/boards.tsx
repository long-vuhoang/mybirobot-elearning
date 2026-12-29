/** Hình các khối mạch: vẽ phẳng, có cạnh dày bên dưới cho ra dáng khối. Và chỗ của từng khối trên bàn lắp. */
import type { ReactNode } from 'react';
import { type BoardId, BOARDS } from './parts.ts';
import type { End } from './rules.ts';
import { TEXT } from './text.ts';

/** Bề dày của khối, thò xuống dưới. */
export const THICK = 9;
export const SIZE: Record<BoardId, readonly [number, number]> = { switch: [90, 90], buck: [140, 90], brain: [230, 160], imu: [96, 74], can: [190, 110], radio: [124, 46] };
export interface Layout { wide: number; high: number; at: Record<BoardId, readonly [number, number]>; /** Đường đi của từng dây, khóa là "từ-tới". */ paths: Record<string, string>; battery: readonly [number, number]; motors: readonly [number, number] }
/** Hai cách bày: màn ngang, và điện thoại dựng đứng. */
export const LAYOUTS: Record<'wide' | 'tall', Layout> = {
  wide: {
    wide: 860, high: 560, battery: [46, 119], motors: [110, 525],
    at: { switch: [138, 74], buck: [290, 74], brain: [385, 200], imu: [98, 262], can: [640, 385], radio: [690, 188] },
    paths: { 'battery-switch': 'M46 119H140', 'switch-buck': 'M226 119H292', 'buck-brain': 'M428 119H500V204', 'switch-can': 'M183 78V40H846V440H826', 'brain-imu': 'M388 299H192', 'brain-can': 'M612 310H735V390', 'brain-radio': 'M612 240H650V211H696', 'can-motors': 'M735 490V525H110' },
  },
  tall: {
    wide: 460, high: 610, battery: [26, 85], motors: [44, 560],
    at: { switch: [70, 40], buck: [224, 40], brain: [140, 172], imu: [16, 392], can: [250, 474], radio: [136, 384] },
    paths: { 'battery-switch': 'M26 85H74', 'switch-buck': 'M156 85H228', 'buck-brain': 'M294 128V176', 'switch-can': 'M115 44V14H452V529H438', 'brain-imu': 'M170 328V360H64V396', 'brain-can': 'M345 328V478', 'brain-radio': 'M212 328V388', 'can-motors': 'M254 560H44' },
  },
};
export const pathOf = (layout: Layout, from: End, to: End): string => layout.paths[`${from}-${to}`]!;

const Word = ({ x, y, size = 13, tone = 'white', children }: { x: number; y: number; size?: number; tone?: string; children: ReactNode }) => <text x={x} y={y} fill={tone} fontSize={size} fontWeight={700} textAnchor="middle">{children}</text>;
const Slab = ({ id, face, edge, holes, children }: { id: BoardId; face: string; edge: string; holes?: boolean; children: ReactNode }) => {
  const [w, h] = SIZE[id];
  return <><rect y={THICK} width={w} height={h} rx={10} fill={edge} /><rect width={w} height={h} rx={10} fill={face} />{children}{holes && [[10, 10], [w - 10, 10], [10, h - 10], [w - 10, h - 10]].map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r={4} fill="white" stroke="goldenrod" strokeWidth={2.5} />)}</>;
};
const DARK = 'rgb(33 39 44)', BLACK = 'rgb(7 9 11)', PLATE = 'rgb(199 206 211)';
const DRAW: Record<BoardId, () => ReactNode> = {
  switch: () => <Slab id="switch" face={DARK} edge={BLACK}><circle cx={45} cy={39} r={27} fill="crimson" stroke="white" strokeWidth={4} /><path d="M45 26v15" stroke="white" strokeWidth={5} strokeLinecap="round" /><Word x={45} y={83} size={12}>{TEXT.board.switch.short}</Word></Slab>,
  buck: () => <Slab id="buck" face={PLATE} edge="slategray"><rect x={12} y={13} width={116} height={64} rx={6} fill={DARK} /><Word x={70} y={41} size={15}>36 V → 12 V</Word><Word x={70} y={62} size={12} tone="gold">{TEXT.board.buck.short}</Word></Slab>,
  // Mạch xanh, đường điện sẫm hơn, chip chính màu đen.
  brain: () => (
    <Slab id="brain" face="rgb(28 120 66)" edge="rgb(14 78 42)" holes>
      <g stroke="rgb(17 92 50)" strokeWidth={3} fill="none"><path d="M20 60h50l20 20h30M20 80h40l24 26h30M210 50h-40l-16 16M210 130h-50l-20-20M60 140v-24h50M30 44h60M176 100h30" /></g>
      <rect x={80} y={46} width={70} height={64} rx={5} fill={BLACK} /><Word x={115} y={75} size={13}>RK3588</Word><Word x={115} y={94} size={12} tone="silver">bộ não</Word>
      <g fill={PLATE}><rect x={198} y={28} width={38} height={24} rx={3} /><rect x={198} y={60} width={38} height={24} rx={3} /></g><rect x={198} y={98} width={38} height={20} rx={3} fill="cornflowerblue" />
      <g fill="goldenrod">{Array.from({ length: 16 }, (_, i) => <rect key={i} x={34 + i * 10} y={18} width={6} height={9} />)}</g><Word x={110} y={137} size={14}>{TEXT.board.brain.short}</Word>
    </Slab>
  ),
  imu: () => <Slab id="imu" face={DARK} edge={BLACK} holes><g stroke="white" strokeWidth={3} fill="none" strokeLinecap="round"><path d="M34 48V22M29 28l5-7 5 7M34 48h28M56 43l7 5-7 5" /></g><Word x={48} y={26} size={12}>X</Word><Word x={74} y={52} size={12}>Y</Word><Word x={48} y={67} size={12}>{TEXT.board.imu.short}</Word></Slab>,
  can: () => <Slab id="can" face={DARK} edge={BLACK} holes><rect x={66} y={34} width={46} height={34} rx={3} fill={BLACK} stroke="dimgray" /><g fill="goldenrod">{[0, 1, 2, 3].map((i) => <rect key={i} x={28 + i * 36} y={84} width={26} height={18} rx={3} />)}</g><path d="M22 46h42M114 44h46v-20M114 58h58" stroke="dimgray" strokeWidth={3} fill="none" /><Word x={95} y={24} size={14}>{TEXT.board.can.short}</Word></Slab>,
  radio: () => <><rect x={0} y={10} width={30} height={26} fill={PLATE} /><rect x={24} y={THICK} width={100} height={46} rx={10} fill="midnightblue" /><rect x={24} width={100} height={46} rx={10} fill="royalblue" /><Word x={74} y={28} size={12}>{TEXT.board.radio.short}</Word></>,
};
export const Board = ({ id }: { id: BoardId }) => <g>{DRAW[id]()}</g>;
/** Một khối đứng riêng, ở khay hoặc đang bay. scale: phóng bao nhiêu so với cỡ gốc. */
export function BoardPicture({ id, scale }: { id: BoardId; scale: number }) { const [w, h] = SIZE[id]; return <svg width={w * scale} height={(h + THICK) * scale} viewBox={`0 0 ${w} ${h + THICK}`} aria-hidden="true"><Board id={id} /></svg>; }
export { BOARDS };
