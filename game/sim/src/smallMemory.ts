/** Bộ chạy policy xin sẵn vùng nhớ dùng chung tối đa 4 GB, và iPhone từ chối ngay: https://bugs.webkit.org/show_bug.cgi?id=255103.
 *  Thư viện không có chỗ chỉnh nên hạ mức xin ở đây. Đo rồi: năm policy cùng mở chỉ dùng 19 MB. Phòng 3D của bài học có bản riêng ở web/lab3d, vì hai bên không dùng chung mã. */
const MOST_PAGES = 1024;
const { Memory } = WebAssembly;
WebAssembly.Memory = new Proxy(Memory, {
  construct: (Real, [wish]: [WebAssembly.MemoryDescriptor]) => new Real(wish.shared && (wish.maximum ?? 0) > MOST_PAGES ? { ...wish, maximum: MOST_PAGES } : wish),
});
export {};
