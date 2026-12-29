import type { Info } from './text.ts';
/** Thẻ thông tin một khối. Lớp 5 không thấy các số kỹ thuật khó. */
export function InfoCard({ info: { title, about, facts, tip }, kid }: { info: Info; kid: boolean }) {
  const shown = facts.filter(({ hard }) => !(kid && hard));
  return <div className="lap-info"><h2>{title}</h2><p>{about}</p>{shown.length > 0 && <dl>{shown.map(({ name, value }) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>}{tip && <p className="lap-tip">{tip}</p>}</div>;
}
