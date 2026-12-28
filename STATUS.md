# Đang ở đâu

Cập nhật: 2026-12-28. Sửa tệp này mỗi khi xong một việc.

## Đã xong

| Giai đoạn trong [docs/09](docs/09-ke-hoach-dung.md) | Trạng thái |
|---|---|
| 0. Nền móng | Xong. CI đã viết cho GitHub Actions nhưng chưa chạy lần nào |
| 1. Khung web và bài lý thuyết | Xong phần mã, chủ dự án đã góp ý một lượt và đã sửa. Chưa thử trên máy tính bảng thật, Firefox, Safari |
| 2. Thực hành 2D | Xong, chủ dự án đã duyệt ảnh. Bốn tiêu chí đạt trên Chrome, Firefox và WebKit của Playwright. Chưa thử trên Safari và máy tính bảng thật |
| 3. Thực hành 3D, phần 1 trên 3 | Khung 3D và hai bài viết code (3.1, 3.4) xong phần mã, chờ chủ dự án duyệt ảnh |
| Nội dung | 68 trên 74 bài. Đủ 32 lý thuyết và 15 ngân hàng ôn chương. Chưa có người chuyên môn duyệt |
| Tách module | Xong. 16 màn giống bản trước khi tách tới từng điểm ảnh |

## Chưa có

- **Bài 3D ghép khối lệnh, kiểm định, ôn chương, phần giáo viên:** có nội dung, chưa có màn.
- **Máy chủ:** mới có lược đồ ở `apps/api/db`. Web chạy bằng dữ liệu giả trong `web/data/fake.ts`.
- **Máy chấm:** `apps/grader` chấm được bài code 3D. Bài khối lệnh, bài 2D và container cách ly chưa làm.
- **Sáu bài chưa có nội dung** vì cần công cụ mới, danh sách ở cuối phần "Sau lần duyệt thứ nhất" trong [DECISIONS.md](DECISIONS.md).

## Việc tiếp theo: giai đoạn 3, thực hành 3D

Đọc [docs/08](docs/08-sdk-va-policy.md), phần Thực hành 3D trong [docs/05](docs/05-ui-ux.md), giai đoạn 3 trong [docs/09](docs/09-ke-hoach-dung.md) và `docs/integration.md` của SDK trong `sdk/`.

Làm giống con lắc 2D: module riêng, một dòng trong `web/screens/lesson/players.tsx`, thêm loại vào `BUILT_KINDS`. Màn Kết quả ở `web/screens/lesson/Result.tsx` dùng lại được. Worker chạy code học sinh phải có tên bắt đầu bằng `student-`.

Đã duyệt trên nhánh `viec/thuc-hanh-3d`: `web/lab3d`, `rules`, `web/data`, `web/screens/lesson`.

1. Khung 3D và bài viết code: xong.
2. Bài khối lệnh (1.3): vùng ghép khối Blockly trong `web/lab3d`. Bài khối đang hiện "Màn này chưa dựng", điều kiện ở `web/screens/lesson/lab3d.tsx`. Cần chủ dự án quyết việc đổi màu khối trong `SDK-CHANGES.md`.
3. Robot tay (T3), bài có thanh trượt làm hỏng robot (1.6, 2.7), và các bài 3D còn lại.

Còn thiếu của phần 1: tải trước SDK khi học sinh đang ở bài ngay trước một bài 3D (`docs/02`).

## Đang chờ chủ dự án

- Thử phòng 3D trên một laptop yếu và một máy tính bảng thật, ghi lại số hình mỗi giây hiện ở góc khung 3D.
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

Kết quả đúng khi bàn giao: `npm test` đạt 84, `npm run test:build` đạt 106, `npm run test:grader` đạt 18, `npm run test:sdk` đạt 119. So kết quả giữa ba trình duyệt: `node apps/web/tests/browsers.ts`. Đo rò bộ nhớ phòng 3D: `node apps/web/tests/memory.ts`. Thiếu `CHROME_PATH` thì phần trình duyệt của SDK tự bỏ qua.
