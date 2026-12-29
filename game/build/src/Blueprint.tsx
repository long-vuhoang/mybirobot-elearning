import { useEffect, useRef } from 'react';
import { type Face, drawBlueprint } from './blueprint.ts';
import { belongs, type Link } from './parts.ts';
import type { Workbench } from './workbench.ts';

/** only: chỉ vẽ một khối của chân trái. Không có thì vẽ cả robot, tô sáng khối mark. */
export function Blueprint({ bench: { bench }, face, only, mark }: { bench: Workbench; face: Face; only?: Link; mark?: Link | null }) {
  const paper = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const draw = (): void => { const inside = (link: Link | null | undefined) => (mesh: (typeof bench.meshes)[number]): boolean => !!link && belongs(bench.partOf(mesh), 'left', link); drawBlueprint(paper.current!, only ? bench.meshes.filter(inside(only)) : bench.meshes, face, only ? () => false : inside(mark)); }, watch = new ResizeObserver(draw);
    watch.observe(paper.current!);
    return () => watch.disconnect();
  }, [bench, face, only, mark]);
  return <canvas ref={paper} className="lap-paper" />;
}
