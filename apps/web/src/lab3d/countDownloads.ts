/** Đếm số byte Worker mô phỏng đã tải để vẽ thanh tiến trình. Phải được import trước SDK, vì SDK gọi fetch ngay khi nạp. */
export interface DownloadReport { kind: 'downloaded'; bytes: number }

const load = globalThis.fetch.bind(globalThis);
let bytes = 0, reported = 0;
/** Báo mỗi khi thêm chừng này, để không gửi hàng nghìn tin. */
const REPORT_EVERY = 250_000;

globalThis.fetch = async (...args) => {
  const response = await load(...args);
  if (!response.ok || !response.body) return response;
  const counted = response.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      bytes += chunk.byteLength;
      if (bytes - reported >= REPORT_EVERY) { reported = bytes; postMessage({ kind: 'downloaded', bytes } satisfies DownloadReport); }
      controller.enqueue(chunk);
    },
  }));
  // Giữ nguyên kiểu nội dung, nếu không trình duyệt không dịch .wasm trong lúc tải được.
  return new Response(counted, { status: response.status, headers: response.headers });
};
