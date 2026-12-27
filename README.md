# MyBiRobot Học

Web học robot humanoid cho học sinh lớp 5, THCS và THPT. Phạm vi và luật dựng ở [AGENTS.md](AGENTS.md), kiến trúc ở [docs/](docs/).

**Đang ở đâu:** nhánh `dev` có giai đoạn 0 và 1 trong [docs/09](docs/09-ke-hoach-dung.md), đang chờ duyệt. Tiếp theo là giai đoạn 2.

## Chạy

Cần Node từ 22.18.

```bash
npm install
npm run dev
```

## Duyệt giao diện

```bash
npm run review
```

Mở http://localhost:4173 rồi bấm một trong ba lớp mẫu ở màn đăng nhập. Đây là bản đã đóng gói, chạy nhanh như bản thật. Khác bản phát hành ở chỗ hiện cả chương chưa đủ nội dung và có nút vào bằng học sinh mẫu. Tiến độ lưu trong trình duyệt. Muốn học lại từ đầu thì xóa dữ liệu của trang này.

| Lệnh | Việc |
|---|---|
| `node apps/web/tests/shots.ts` | Chụp 16 màn, ghép cạnh ảnh mẫu, ghi vào `test-results/man-hinh` |
| `node apps/web/tests/smooth.ts` | Đo số hình mỗi giây khi CPU chậm 6 lần, và thời gian tải trên 4G chậm |

Hai lệnh này cần `npm run build:review` trước.

## Kiểm tra

| Lệnh | Việc |
|---|---|
| `npm run check:content` | Nội dung bài học đúng khuôn |
| `npm run content:print` | In toàn bộ bài học kèm đáp án ra `test-results/noi-dung.md` để duyệt câu chữ |
| `npm run typecheck` | Kiểu dữ liệu |
| `npm test` | Kiểm thử đơn vị, nội dung, ranh giới giữa các gói |
| `npm run build`, `npm run build:review`, rồi `npm run test:build` | Không lộ đáp án. Học trọn cả 32 bài lý thuyết, ba bài mẫu thử thêm bằng phím và cảm ứng. Không tràn ngang, đạt kiểm tra tiếp cận |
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
