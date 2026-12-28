/** Tin nhắn trong lúc robot chạy: chữ do học sinh in ra và cảnh báo của SDK. */
export interface Message { kind: 'log' | 'warning'; text: string; count: number }
const MAX = 100;

/** Cảnh báo trong vòng lặp chỉ khác nhau ở con số, ví dụ "setVelocity: wz = 1,194 vượt giới hạn". */
const subject = (text: string): string => text.split(' = ')[0]!;

/** Cảnh báo cùng một chuyện thì gộp lại và đếm, để không che mất code. Chữ học sinh in ra thì giữ nguyên từng dòng. */
export function addMessage(messages: readonly Message[], kind: Message['kind'], text: string): Message[] {
  const same = kind === 'warning' ? messages.findIndex((message) => message.kind === kind && subject(message.text) === subject(text)) : -1;
  return same < 0 ? [...messages, { kind, text, count: 1 }].slice(-MAX) : messages.map((message, i) => (i === same ? { ...message, count: message.count + 1 } : message));
}
