# Đang ở đâu

Cập nhật: 2026-12-28. Sửa tệp này mỗi khi xong một việc.

## Đã xong

| Giai đoạn trong [docs/09](docs/09-ke-hoach-dung.md) | Trạng thái |
|---|---|
| 0. Nền móng | Xong. CI đã viết cho GitHub Actions nhưng chưa chạy lần nào |
| 1. Khung web và bài lý thuyết | Xong phần mã, chủ dự án đã góp ý một lượt và đã sửa. Chưa thử trên máy tính bảng thật, Firefox, Safari |
| Nội dung | 68 trên 74 bài. Đủ 32 lý thuyết và 15 ngân hàng ôn chương. Chưa có người chuyên môn duyệt |
| Tách module | Xong. 16 màn giống bản trước khi tách tới từng điểm ảnh |

## Chưa có

- **Phòng thực hành 2D, 3D, kiểm định, ôn chương, phần giáo viên:** có nội dung, chưa có màn.
- **Máy chủ:** mới có lược đồ ở `apps/api/db`. Web chạy bằng dữ liệu giả trong `web/data/fake.ts`.
- **Máy chấm:** `apps/grader` chấm được bài code 3D. Bài khối lệnh, bài 2D và container cách ly chưa làm.
- **Sáu bài chưa có nội dung** vì cần công cụ mới, danh sách ở cuối phần "Sau lần duyệt thứ nhất" trong [DECISIONS.md](DECISIONS.md).

## Việc tiếp theo: giai đoạn 2, con lắc 2D

Đọc [docs/07](docs/07-thuc-hanh-2d.md), phần Thực hành 2D trong [docs/05](docs/05-ui-ux.md), ba ảnh `thuc-hanh-2d-*` và `reference/ui/ma-nguon-mau/ThucHanh2D.html`.

1. Tạo module `web/lab2d` ở `apps/web/src/lab2d/`, dùng `lab2d`, `contracts`, `ui`, `web/lang`.
2. Worker huấn luyện gửi kết quả sau mỗi 100 lượt. Tắt Worker khi 2 giây không trả lời.
3. Ba cách đặt phần thưởng: `cards`, `sliders`, `code`. Bài mẫu là `lop5.c5.b3`, `thcs.c5.b2`, `thpt.c4.b3`.
4. Nối vào `web/screens/lesson/players.tsx` và `BUILT_KINDS`.
5. Màn Kết quả theo ảnh `ket-qua-*`.

Cần xin duyệt trước: `rules` (thêm module, CSP riêng cho Worker), `web/data` (loại bài mới, nộp bài), `web/screens/lesson` (một dòng trong bảng), và `web/app` nếu màn Kết quả có đường dẫn riêng.

Xong khi đạt bốn tiêu chí của giai đoạn 2 trong `docs/09`.

## Đang chờ chủ dự án

- Duyệt giao diện và nội dung trên nhánh `dev`. Việc xong và đạt kiểm tra thì gộp vào `dev`. Nhánh `main` chỉ tạo khi chủ dự án duyệt bản hoạt động đầy đủ đầu tiên.
- Người có chuyên môn đọc lại bài học: `npm run content:print`. Nên soát kỹ các bài mô-men, đòn bẩy và "Phần thưởng của robot hai chân", vì nguồn của chúng chỉ đọc được một phần.
- Bốn việc trong [SDK-CHANGES.md](SDK-CHANGES.md).
- Đáp án câu "Policy này yếu nhất ở điểm nào?" đang nằm trong tệp gửi xuống trình duyệt. Muốn giấu thì phải đổi `contracts`, quyết trước giai đoạn 5.
- Các màn chưa có thiết kế ở cuối `docs/05`.

## Chạy trên máy mới

Cần Node từ 22.18 và Git.

```bash
npm ci
npx playwright-core install chromium   # nếu máy chưa có Chrome
export CHROME_PATH=...                 # đường dẫn tới tệp chrome, nếu không nằm ở /usr/bin
npm run ci
npm run review                         # http://localhost:4173
```

Kết quả đúng khi bàn giao: `npm test` đạt 67, `npm run test:build` đạt 77, `npm run test:grader` đạt 18, `npm run test:sdk` đạt 119. Thiếu `CHROME_PATH` thì phần trình duyệt của SDK tự bỏ qua.
