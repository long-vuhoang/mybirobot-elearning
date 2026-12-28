/** Bài làm dở của học sinh, để tải lại trang hay bấm Làm lại không mất. Hết khi đóng trình duyệt, vì trường dùng máy chung. */
const keyOf = (username: string, lessonId: string): string => `mybirobot.nhap.${username}.${lessonId}`;

/** Không đọc được thì coi như chưa có. Nơi dùng phải tự kiểm tra vì bản nháp có thể của bản web cũ. */
export function readDraft(username: string, lessonId: string): unknown {
  try { return JSON.parse(sessionStorage.getItem(keyOf(username, lessonId)) ?? 'null'); } catch { return null; }
}
export function saveDraft(username: string, lessonId: string, draft: unknown): void {
  try { sessionStorage.setItem(keyOf(username, lessonId), JSON.stringify(draft)); } catch { /* Trình duyệt chặn bộ nhớ trang: vẫn làm bài được, chỉ không giữ bản nháp. */ }
}
