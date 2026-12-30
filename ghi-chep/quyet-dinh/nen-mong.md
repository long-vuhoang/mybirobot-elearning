# Quyết định: nền móng

Mới nhất ở dưới cùng. Mục lục: [DECISIONS.md](../../DECISIONS.md).

## Giai đoạn 0

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Nơi đặt kho mã | Cùng chỗ với tài liệu | `AGENTS.md`, `docs/`, `reference/` luôn nằm cạnh mã |
| Đặt SDK | Năm gói ở `packages/`, chép nguyên. Kiểm thử, công cụ, web mẫu và tài liệu của SDK ở `sdk/` | `docs/02` yêu cầu gói nằm ở `packages/`. Trong `sdk/packages` có năm liên kết tượng trưng tới đúng năm gói đó, `sdk/node_modules` cũng là liên kết, nên bộ kiểm thử SDK chạy được mà không sửa dòng nào. Trên Windows cần bật `git config core.symlinks true` |
| Bản `three` | Ghim 0.180.0 bằng `overrides` | `viewer-adapter` nhận từ 0.160 trở lên nên npm tự lấy 0.188, khác bản `docs/02` đã khóa |
| `contracts` dùng Zod | Có, là phụ thuộc duy nhất | `docs/02` ghi không phụ thuộc gì, nhưng `contracts.ts` yêu cầu schema lúc chạy. Kiểu và schema lệch nhau thì `npm run typecheck` báo lỗi |
| `scoring`, `lab2d` | Giữ tệp `.mjs` gốc, thêm khai báo kiểu `.d.mts` | Phần đã chạy đúng thì không viết lại |
| Nội dung công khai | Danh sách cho phép: `course.*.json`, `lessons/`, `labs/` | Thư mục mới thêm vào `content/` mặc định không bị lộ |
| Phông | Gói `@fontsource`, phát từ máy chủ của mình | Đúng `docs/02`. Đặt `assetsInlineLimit: 0` để phông không thành `data:` và bị CSP chặn |
| Lựa chọn nền sáng/tối | Chưa lưu, tải lại thì về nền tối | `docs/05` yêu cầu lưu theo tài khoản, phần đó có ở giai đoạn 1 và 4 |
| CI | GitHub Actions, ba việc song song | Tài liệu không chỉ định nơi chạy. Mọi bước đều là lệnh npm nên đổi nơi khác dễ |
| `apps/api` | Mới có lược đồ và `package.json` | API dựng ở giai đoạn 4 |
| `apps/grader` | Đã đặt sẵn `regrade` và sáu kiểm thử | Phần này chạy được rồi, để CI canh từ đầu |

## Tách module và bàn giao

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Nơi khai báo module | Một tệp `modules.json`, công cụ và tài liệu đều đọc từ đó | Khai báo ở nhiều nơi thì sớm muộn cũng lệch nhau |
| Lint | Biome cho lỗi mã, `tools/modules.ts` cho ranh giới | Biome nhanh và không phụ thuộc TypeScript 7. Luật về cổng vào, CSS và phạm vi sửa thì không công cụ có sẵn nào làm đủ |
| Không bật định dạng tự động | Tắt phần formatter của Biome | Bật lên sẽ đổi gần hết các dòng, khó xem lại thay đổi. Muốn bật thì làm thành một việc riêng |
| Câu chữ và CSS | Tách theo module | Trước đó 15 tệp dùng chung một tệp câu chữ, mọi màn dùng chung một tệp CSS |
| Trình phát bài | Không còn biết dữ liệu, âm thanh, đường dẫn | Dùng lại được cho màn ôn chương |
| Duyệt sửa lan | `approvals.json` theo nhánh, kiểm tra ở git hook và CI | Có dấu vết ai duyệt gì, và hết hiệu lực khi nhánh xong |

## Gói `grading`

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Chuyển những gì | Hàm tính sao 2D và 3D, cùng phần huấn luyện và dịch hàm phần thưởng của bài 2D | Máy chủ phải tập lại y hệt thì mới ra cùng số đo, rồi mới ra cùng số sao |
| Hai cửa vào | `grading/lab2d` và `grading/lab3d`, không có cửa chung | Phòng 2D không phải tải SDK của phòng 3D |
| Thay `Math.sin`, `Math.cos` | Thành hàm `shareTrig()`, nơi nào cần thì gọi | Trước đây chỉ có trong Worker của web, máy chấm rất dễ quên |
| Để lại ở web | Bản nháp, thanh trượt làm khó robot, câu nhận xét | Thuộc về giao diện, không ảnh hưởng tới số sao |
