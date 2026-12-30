/** Hàng chờ gửi: việc nào của học sinh cũng ghi vào máy trước rồi mới gửi, nên mất mạng, đóng tab hay mất điện đều không mất câu trả lời.
 *  Mỗi học sinh một hàng riêng, vì trường dùng máy chung. Không biết gì về HTTP: gửi thế nào do nơi tạo ra nó quyết định. */
import type { Opinion, PollAnswer, StepAttempt } from 'contracts';
import { type ApiFailure, Unreachable } from './api.ts';

export type Job =
  | { kind: 'attempt'; lessonId: string; attempt: StepAttempt }
  | { kind: 'step'; lessonId: string; stepIndex: number }
  | { kind: 'complete'; lessonId: string }
  /** Phiếu ý kiến. Gửi xong là bỏ khỏi máy ngay, nên máy dùng chung không giữ lại ai trả lời gì. */
  | { kind: 'opinion'; chapterId: string; opinion: Opinion | null }
  | { kind: 'poll'; pollId: string; answers: PollAnswer[] | null };
/** order: việc xếp trước gửi trước. Ghi lại cùng id thì thay việc cũ, ví dụ câu đang dở chỉ cần nhớ câu mới nhất. */
export interface Item { id: string; user: string; order: number; job: Job }

/** Nơi cất hàng chờ. */
export interface Shelf {
  put(item: Item): Promise<void>;
  list(user: string): Promise<Item[]>;
  /** Chỉ bỏ nếu chưa bị việc mới hơn thay chỗ trong lúc gửi. */
  remove(item: Item): Promise<void>;
}

export function memoryShelf(): Shelf {
  const items = new Map<string, Item>();
  return {
    put: async (item) => { items.set(item.id, item); },
    list: async (user) => [...items.values()].filter((item) => item.user === user),
    remove: async ({ id, order }) => { if (items.get(id)?.order === order) items.delete(id); },
  };
}

const settled = <T>(request: IDBRequest<T>): Promise<T> => new Promise((resolve, reject) => { request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
/** Trình duyệt chặn bộ nhớ trang, hoặc hết chỗ, thì cất tạm trong trang: vẫn học được, chỉ mất nếu đóng tab lúc chưa có mạng. */
export function browserShelf(): Shelf {
  const spare = memoryShelf();
  let opening: Promise<IDBDatabase> | undefined;
  const open = (): Promise<IDBDatabase> => {
    opening ??= (async () => {
      const request = indexedDB.open('mybirobot', 1);
      request.onupgradeneeded = () => { request.result.createObjectStore('cho-gui', { keyPath: 'id' }).createIndex('user', 'user'); };
      return settled(request);
    })();
    return opening;
  };
  const store = async (mode: IDBTransactionMode): Promise<IDBObjectStore> => (await open()).transaction('cho-gui', mode).objectStore('cho-gui');
  return {
    async put(item) { try { await settled((await store('readwrite')).put(item)); } catch { await spare.put(item); } },
    async list(user) {
      const kept = await spare.list(user);
      try { return [...await settled((await store('readonly')).index('user').getAll(user) as IDBRequest<Item[]>), ...kept]; } catch { return kept; }
    },
    async remove(item) {
      await spare.remove(item);
      try { const items = await store('readwrite'), now = await settled(items.get(item.id) as IDBRequest<Item | undefined>); if (now?.order === item.order) await settled(items.delete(item.id)); } catch { /* Không mở được thì cũng không có gì để bỏ. */ }
    },
  };
}

/** Mỗi lúc chỉ một tab được gửi, để thứ tự không lẫn. */
export type Lock = (work: () => Promise<void>) => Promise<void>;
export function browserLock(): Lock {
  let turn: Promise<void> = Promise.resolve();
  return (work) => {
    if (navigator.locks) return navigator.locks.request('mybirobot.cho-gui', work) as Promise<void>;
    const mine = turn.then(work);
    turn = mine.catch(() => undefined);
    return mine;
  };
}

export interface Outbox {
  /** Cất rồi gửi. Trả câu trả lời của máy chủ cho đúng việc này, hoặc ném lỗi; việc bị kẹt vì mạng hay vì đã đăng xuất thì vẫn nằm trong hàng. */
  post(user: string, id: string, job: Job): Promise<unknown>;
  /** Gửi những gì còn trong hàng. Không bao giờ ném lỗi. */
  flush(user: string): Promise<void>;
}
export interface OutboxOptions {
  shelf: Shelf; lock: Lock;
  send(item: Item): Promise<unknown>;
  /** Hàng của học sinh này có đang kẹt vì mạng không. */
  onWaiting(user: string, waiting: boolean): void;
  /** Vừa gửi bù xong những việc không còn ai chờ kết quả: tiến độ trên máy chủ đã khác với trên màn. */
  onCaughtUp(user: string): void;
}

export function createOutbox({ shelf, lock, send, onWaiting, onCaughtUp }: OutboxOptions): Outbox {
  let last = 0;
  // Hai việc cùng một phần nghìn giây vẫn phải có trước có sau.
  const nextOrder = (): number => { last = Math.max(last + 0.001, Date.now()); return last; };
  /** Những việc trong trang này còn đang chờ câu trả lời, và câu trả lời đã về. Một lượt gửi có thể gửi hộ cả việc của lượt sau. */
  const awaited = new Set<string>(), results = new Map<string, { value: unknown } | { error: unknown }>();

  /** Gửi lần lượt tới khi hết hàng, hoặc tới khi kẹt thì ném lỗi. */
  const drain = async (user: string): Promise<void> => {
    let quiet = 0;
    // Bộ nhớ trang hỏng giữa chừng thì không bỏ được việc đã gửi. Nhớ lại để không gửi nó mãi.
    const sent = new Set<string>(), markOf = ({ id, order }: Item): string => `${id}@${order}`;
    try {
      for (;;) {
        const items = (await shelf.list(user)).filter((item) => !sent.has(markOf(item))).sort((a, b) => a.order - b.order);
        if (!items.length) break;
        for (const item of items) {
          let result: { value: unknown } | { error: unknown };
          try { result = { value: await send(item) }; } catch (error) {
            if (error instanceof Unreachable || (error as ApiFailure).code === 'UNAUTHENTICATED') { onWaiting(user, error instanceof Unreachable); throw error; }
            // Máy chủ đã từ chối thì gửi lại cũng vậy. Giữ lại là chặn mọi việc phía sau mãi mãi.
            result = { error };
          }
          sent.add(markOf(item));
          await shelf.remove(item);
          if (awaited.has(item.id)) results.set(item.id, result); else quiet++;
        }
      }
      onWaiting(user, false);
    } finally { if (quiet) onCaughtUp(user); }
  };

  return {
    async post(user, id, job) {
      const item: Item = { id, user, order: nextOrder(), job };
      awaited.add(id);
      try {
        await shelf.put(item);
        let value: unknown;
        await lock(async () => {
          let stuck: { error: unknown } | undefined;
          if (!results.has(id)) await drain(user).catch((error: unknown) => { stuck = { error }; });
          const result = results.get(id);
          // Kẹt ở việc phía sau thì việc này vẫn xong rồi.
          if (!result && stuck) throw stuck.error;
          if (result && 'error' in result) throw result.error;
          // Tab khác đã gửi hộ thì hỏi lại: cùng khóa nên máy chủ trả đúng câu trả lời cũ.
          value = result ? result.value : await send(item);
        });
        return value;
      } finally { awaited.delete(id); results.delete(id); }
    },
    async flush(user) { try { await lock(() => drain(user)); } catch { /* Còn kẹt thì lần sau gửi tiếp. */ } },
  };
}
