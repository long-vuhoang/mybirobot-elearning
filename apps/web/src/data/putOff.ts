/** Những phiếu em bấm Để sau. Nhớ tới khi đăng xuất hoặc đóng trình duyệt, để không mời lại liên tục trong cùng một buổi. */
const KEY = 'mybirobot.de-sau';
/** Trình duyệt chặn bộ nhớ trang thì nhớ tạm trong trang. */
let spare: string[] = [];
const all = (): string[] => { try { return [...JSON.parse(sessionStorage.getItem(KEY) ?? '[]') as string[], ...spare]; } catch { return spare; } };

export const isPutOff = (survey: string): boolean => all().includes(survey);
export function putOff(survey: string): void { spare = [...spare, survey]; try { sessionStorage.setItem(KEY, JSON.stringify([...new Set(all())])); } catch { /* đã nhớ tạm ở trên */ } }
export function forgetPutOff(): void { spare = []; try { sessionStorage.removeItem(KEY); } catch { /* không có gì để bỏ */ } }
