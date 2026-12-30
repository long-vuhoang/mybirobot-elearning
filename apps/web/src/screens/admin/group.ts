/** Đang xem lớp nào hay khối nào. Nằm trong địa chỉ trang, nên đổi tab, bấm Quay lại hay tải lại trang vẫn giữ. */
import type { SchoolClass } from 'contracts';
import { useSearch } from 'wouter';
import type { Group } from '../../data/index.ts';
import { TEXT } from './text.ts';

export interface Viewing { group: Group; /** Các lớp của khối đang xem, hoặc đúng một lớp. */ rooms: SchoolClass[]; name: string; /** Đem sang tab khác. */ query: string }
const T = TEXT.effect;
/** null khi trường chưa có lớp nào. Địa chỉ trỏ tới lớp đã xóa thì về khối đầu tiên của năm học mới nhất. */
export function viewingOf(classes: readonly SchoolClass[], search: string): Viewing | null {
  const asked = new URLSearchParams(search), room = classes.find(({ id }) => id === asked.get('lop')), first = classes[0];
  if (room) return { group: { classId: room.id }, rooms: [room], name: TEXT.className(room.name), query: `lop=${encodeURIComponent(room.id)}` };
  if (!first) return null;
  const { schoolYear: year, grade } = classes.find((one) => one.schoolYear === asked.get('nam') && String(one.grade) === asked.get('khoi')) ?? first;
  return { group: { year, grade }, rooms: classes.filter((one) => one.schoolYear === year && one.grade === grade), name: T.grade(grade), query: `nam=${year}&khoi=${grade}` };
}
export const useViewing = (classes: readonly SchoolClass[]): Viewing | null => viewingOf(classes, useSearch());
