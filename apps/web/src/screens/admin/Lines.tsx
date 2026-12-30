/** Bảng mà cả dòng là một đường dẫn: bấm chỗ nào cũng được, bàn phím dừng một lần ở mỗi dòng. */
import type { ReactNode } from 'react';
import { Link } from 'wouter';

/** wide: giấu trên điện thoại. */
export interface Column<Row> { label: string; num?: boolean; wide?: boolean; cell(row: Row): ReactNode }
interface Props<Row> { /** Độ rộng các cột, xem admin.css. */ kind: string; columns: readonly Column<Row>[]; rows: readonly Row[]; keyOf(row: Row): string; href?(row: Row): string }

const looks = ({ num, wide }: Pick<Column<never>, 'num' | 'wide'>): string => `${num ? 'ad-num' : ''}${wide ? ' ad-wide' : ''}`;
/** Dòng tiêu đề giấu với máy đọc màn hình, nên mỗi ô tự mang tên cột của nó. */
export function Lines<Row>({ kind, columns, rows, keyOf, href }: Props<Row>) {
  const cells = (row: Row): ReactNode => columns.map((column, i) => <span key={column.label} className={looks(column)}>{i > 0 && <span className="sr-only"> {column.label}: </span>}{column.cell(row)}</span>);
  return (
    <div className="ad-list">
      <div className="ad-line ad-lines-head" data-kind={kind} aria-hidden="true">{columns.map((column) => <span key={column.label} className={looks(column)}>{column.label}</span>)}</div>
      {rows.map((row) => (href ? <Link key={keyOf(row)} href={href(row)} className="ad-line" data-kind={kind}>{cells(row)}</Link> : <div key={keyOf(row)} className="ad-line" data-kind={kind}>{cells(row)}</div>))}
    </div>
  );
}
