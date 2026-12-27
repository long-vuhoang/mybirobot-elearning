# Quyết định khi dựng

Ghi những chỗ tài liệu không nói tới, hoặc bản dựng khác tài liệu. Mới nhất ở dưới cùng.

## Giai đoạn 0

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Nơi đặt kho mã | Ngay trong thư mục tài liệu này | `AGENTS.md`, `docs/`, `reference/` luôn nằm cạnh mã |
| Đặt SDK | Năm gói ở `packages/`, chép nguyên. Kiểm thử, công cụ, web mẫu và tài liệu của SDK ở `sdk/` | `docs/02` yêu cầu gói nằm ở `packages/`. Trong `sdk/packages` có năm liên kết tượng trưng tới đúng năm gói đó, `sdk/node_modules` cũng là liên kết, nên bộ kiểm thử SDK chạy được mà không sửa dòng nào. Trên Windows cần bật `git config core.symlinks true` |
| Thư mục `mybirobot_sdk/` gốc | Giữ nguyên, không đưa vào git | Bản dùng thật nằm ở `packages/` và `sdk/` |
| Bản `three` | Ghim 0.180.0 bằng `overrides` | `viewer-adapter` nhận từ 0.160 trở lên nên npm tự lấy 0.188, khác bản `docs/02` đã khóa |
| `contracts` dùng Zod | Có, là phụ thuộc duy nhất | `docs/02` ghi không phụ thuộc gì, nhưng `contracts.ts` yêu cầu schema lúc chạy. Kiểu và schema lệch nhau thì `npm run typecheck` báo lỗi |
| `scoring`, `lab2d` | Giữ tệp `.mjs` gốc, thêm khai báo kiểu `.d.mts` | Phần đã chạy đúng thì không viết lại |
| Nội dung công khai | Danh sách cho phép: `course.*.json`, `lessons/`, `labs/` | Thư mục mới thêm vào `content/` mặc định không bị lộ |
| Kiểm tra ranh giới giữa các gói | Kiểm thử `tools/boundaries.test.ts`, không dùng ESLint | Chỉ cần xét câu import, không cần thêm công cụ |
| Phông | Gói `@fontsource`, phát từ máy chủ của mình | Đúng `docs/02`. Đặt `assetsInlineLimit: 0` để phông không thành `data:` và bị CSP chặn |
| Lựa chọn nền sáng/tối | Chưa lưu, tải lại thì về nền tối | `docs/05` yêu cầu lưu theo tài khoản, phần đó có ở giai đoạn 1 và 4 |
| CI | GitHub Actions, ba việc song song | Tài liệu không chỉ định nơi chạy. Mọi bước đều là lệnh npm nên đổi nơi khác dễ |
| `apps/api` | Mới có lược đồ và `package.json` | API dựng ở giai đoạn 4 |
| `apps/grader` | Đã đặt sẵn `regrade` và sáu kiểm thử | Phần này chạy được rồi, để CI canh từ đầu |

## Giai đoạn 1

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Màn Đăng nhập | Dựng sớm, dùng API giả | Màn đã duyệt hình, và người duyệt cần chỗ đổi giữa ba cấp học |
| Ba bản dựng | `dev`, `duyet`, phát hành | Bản phát hành ẩn chương chưa đủ nội dung nên hiện chưa có gì để xem. Bản duyệt hiện hết |
| Thư viện | `wouter` cho đường dẫn, React Query cho dữ liệu | Nhỏ. Cả web 98 KB nén, dưới mức 300 KB |
| Nút "Em chưa biết/Mình chưa biết" | Ghi nguyên văn như `docs/05` | Ảnh mẫu ghi "Em chưa biết", nhưng `docs` đứng trước ảnh. Chờ chủ dự án xác nhận |
| Hình đang để thử, chưa phải câu trả lời | Kéo thì dải phản hồi vẫn giữ | Gợi ý bảo học sinh kéo và đọc số, nên không được biến mất khi đang kéo |
| Câu đoán trả lời sai | Vẫn đổi lựa chọn được | Bảng trong `docs/06` không loại trừ câu đoán |
| Khớp trên robot | Chưa chọn thì chưa khoanh | Màn mẫu khoanh sẵn khớp hông, đúng vào đáp án |
| Laptop màn thấp | Dưới 760 px thì thu hình lại | Ở 1366 × 650 các lựa chọn bị khuất, học sinh không biết phải cuộn |
| Lộ trình trên điện thoại | Khung nổi dính đáy màn hình | Màn mẫu đặt ở cuối trang, phải cuộn qua 25 bài mới thấy nút Học tiếp |
| Màu chữ trên vật nặng | Thêm `--on-force` trong `packages/ui/src/base.css` | Màn mẫu có dùng, `tokens.css` thiếu |

Chỗ khác ảnh mẫu, ngoài những chỗ `docs/05` đã nêu:

| Màn | Khác | Lý do |
|---|---|---|
| Trang chủ | Thêm chữ "đang soạn" dưới tên bài | `docs/04` yêu cầu ở bản phát triển |
| Trang chủ, Lộ trình THPT | Bài thực hành không có "Bước 2 trên 3" | Bài thực hành không chia bước trong hợp đồng dữ liệu |
| Bài lý thuyết THPT, bước 2 | Cánh tay ngắn hơn, vai ở giữa khung | Theo màn mẫu thì tay bị cắt mất khi góc vượt khoảng 110° |
| Đăng nhập | Có khung "Bản duyệt" | Chỉ ở bản duyệt, bản phát hành không có |
| Tài khoản | Tên trường là "Trường dùng thử" | Màn mẫu để trống tên trường |

Còn lại của giai đoạn 1: chưa thử trên máy tính bảng thật, Firefox và Safari. Cảm ứng mới thử bằng giả lập trong Chrome.
