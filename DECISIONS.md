# Quyết định khi dựng

Ghi những chỗ tài liệu không nói tới, hoặc bản dựng khác tài liệu. Mới nhất ở dưới cùng.

## Giai đoạn 0

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Nơi đặt kho mã | Ngay trong thư mục tài liệu này | `AGENTS.md`, `docs/`, `reference/` luôn nằm cạnh mã |
| Đặt SDK | Năm gói ở `packages/`, chép nguyên. Kiểm thử, công cụ, web mẫu và tài liệu của SDK ở `sdk/` | `docs/02` yêu cầu gói nằm ở `packages/`. `sdk/packages` và `sdk/node_modules` là liên kết tượng trưng, nên bộ kiểm thử SDK chạy được mà không sửa dòng nào. Trên Windows cần bật `git config core.symlinks true` |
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
