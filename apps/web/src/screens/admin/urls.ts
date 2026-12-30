/** Địa chỉ trong khu quản trị. Không bao giờ có họ tên hay mật khẩu trong địa chỉ. */
export const HOME = '/quan-tri', ROSTER = '/quan-tri/nhap', CLASSES = '/quan-tri/lop', STUDENTS = '/quan-tri/hoc-sinh', AUDIT = '/quan-tri/nhat-ky', POLLS = '/quan-tri/phieu', NEW_POLL = '/quan-tri/phieu/moi', EFFECT = '/quan-tri/hieu-qua', OPINIONS = '/quan-tri/hieu-qua/y-kien';
export const classUrl = (id: string): string => `${CLASSES}/${encodeURIComponent(id)}`;
export const pollUrl = (id: string): string => `${POLLS}/${encodeURIComponent(id)}`;
export const pollEditUrl = (id: string): string => `${pollUrl(id)}/sua`;
export const studentUrl = (id: string): string => `${STUDENTS}/${encodeURIComponent(id)}`;
export const classLearningUrl = (id: string): string => `${classUrl(id)}/hoc-tap`;
export const studentLearningUrl = (id: string): string => `${studentUrl(id)}/hoc-tap`;
