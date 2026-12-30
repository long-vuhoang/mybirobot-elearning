/** Địa chỉ trong khu quản trị. Không bao giờ có họ tên hay mật khẩu trong địa chỉ. */
export const HOME = '/quan-tri', ROSTER = '/quan-tri/nhap', CLASSES = '/quan-tri/lop', STUDENTS = '/quan-tri/hoc-sinh', AUDIT = '/quan-tri/nhat-ky';
export const classUrl = (id: string): string => `${CLASSES}/${encodeURIComponent(id)}`;
export const studentUrl = (id: string): string => `${STUDENTS}/${encodeURIComponent(id)}`;
