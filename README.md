# MyBiRobot Học

Web học robot humanoid cho học sinh lớp 5, THCS và THPT. Phạm vi và luật dựng ở [AGENTS.md](AGENTS.md), kiến trúc ở [docs/](docs/).

**Đang ở đâu:** xong giai đoạn 0 trong [docs/09](docs/09-ke-hoach-dung.md). Tiếp theo là giai đoạn 1.

## Chạy

Cần Node từ 22.18.

```bash
npm install
npm run dev
```

## Kiểm tra

| Lệnh | Việc |
|---|---|
| `npm run check:content` | Nội dung bài học đúng khuôn |
| `npm run typecheck` | Kiểu dữ liệu |
| `npm test` | Kiểm thử đơn vị, nội dung, ranh giới giữa các gói |
| `npm run build` rồi `npm run test:build` | Bản build không lộ đáp án, mở được trong Chrome |
| `npm run test:grader` | Chấm lại bài ở máy chủ |
| `npm run test:sdk` | Toàn bộ kiểm thử của SDK |
| `npm run ci` | Tất cả các lệnh trên |

Máy chưa có Chrome thì chạy `npx playwright-core install chromium`, rồi đặt `CHROME_PATH` tới tệp `chrome` vừa tải. Thiếu `CHROME_PATH` thì kiểm thử trình duyệt của SDK tự bỏ qua.

## Thư mục

| Thư mục | Có gì |
|---|---|
| `apps/` | `web`, `api`, `grader` |
| `packages/` | `contracts`, `scoring`, `lab2d`, `ui` và năm gói SDK (không sửa) |
| `sdk/` | Kiểm thử, công cụ, web mẫu và tài liệu của SDK |
| `content/`, `policies/` | Nội dung bài học và gói policy |
| `reference/` | Bản tham khảo gốc, chỉ để đối chiếu |

Quyết định khi dựng ghi ở [DECISIONS.md](DECISIONS.md), việc cần SDK đổi ghi ở [SDK-CHANGES.md](SDK-CHANGES.md).
