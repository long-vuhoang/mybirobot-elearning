# Cách làm việc trong kho này

Dành cho người và AI. Luật của sản phẩm ở [AGENTS.md](AGENTS.md), sơ đồ mã ở [ARCHITECTURE.md](ARCHITECTURE.md).

## Một việc, một nhánh, một module

1. Đọc [STATUS.md](STATUS.md) để biết đang ở đâu.
2. Tạo nhánh từ `dev`, ví dụ `git switch -c viec/sua-hinh-banh-rang`.
3. Xem phần định sửa ảnh hưởng tới đâu: `npm run impact -- web/widgets`.
4. Sửa trong module đó. Kiểm thử trình duyệt, `STATUS.md` và `DECISIONS.md` được sửa kèm.
5. Chạy kiểm tra theo bảng bên dưới.
6. Commit. Git tự chạy `check:scope` và `lint`, sai thì không cho commit.
7. Chủ dự án duyệt rồi mới gộp vào `dev`.

## Khi phải sửa ngoài module

Ba trường hợp phải được chủ dự án duyệt **trước khi sửa**:

- Sửa module thứ hai.
- Sửa module mức Chung.
- Sửa cổng vào của module đang có nơi khác dùng.

Cách xin duyệt:

1. Dừng lại và nói rõ: sửa module nào, vì sao không làm được trong module hiện tại, những nơi nào bị ảnh hưởng theo `npm run impact`, và sẽ kiểm tra lại bằng gì.
2. Chờ chủ dự án trả lời đồng ý. Im lặng không phải là đồng ý.
3. Được duyệt thì thêm một mục vào [approvals.json](approvals.json), rồi mới sửa:

```json
[
  {
    "branch": "viec/con-lac-2d",
    "modules": ["web/data", "rules"],
    "reason": "Thêm loại bài lab2d và module mới",
    "approvedBy": "chủ dự án",
    "date": "2027-01-05"
  }
]
```

AI không được tự thêm mục khi chưa có câu đồng ý của chủ dự án. Phê duyệt chỉ có giá trị cho đúng nhánh và đúng module đã ghi.

Không dùng `git commit --no-verify`, không nới luật trong `modules.json`, `biome.json` hay `tools/` để qua được kiểm tra. Các tệp đó cũng thuộc mức Chung.

### Máy chặn được tới đâu

| Lớp | Chặn gì | Giới hạn |
|---|---|---|
| `.claude/settings.json` | Claude Code phải hỏi bạn trước khi sửa tệp mức Chung hoặc `approvals.json` | Không chặn lệnh shell, không áp dụng cho công cụ khác |
| Git hook | Không cho commit khi lan phạm vi hoặc lint lỗi | Bỏ qua được bằng `--no-verify` |
| CI trên GitHub | Chạy lại đúng các kiểm tra đó cho mỗi pull request | Chỉ có khi kho ở trên GitHub. Nên bật yêu cầu duyệt cho nhánh `dev` |

## Kiểm tra

| Vừa sửa | Chạy |
|---|---|
| Bất kỳ thứ gì | `npm run check:scope`, `npm run lint`, `npm run typecheck`, `npm test` |
| Web | Thêm `npm run build`, `npm run build:review`, `npm run build:server`, `npm run test:build` |
| Giao diện | Thêm `node apps/web/tests/shots.ts` rồi so ảnh trong `test-results/man-hinh` |
| Bài học | `npm run check:content`, và `npm run test:build` nếu là bài lý thuyết |
| Máy chấm, `grading`, `lab2d` | `npm run test:grader`, cần Docker |
| Máy chủ API, hoặc `web/data` | `npm run test:api`, `npm run test:server`, cần Docker |
| Phiên bản thư viện, SDK, policy | `npm run test:sdk` |
| Trước khi gộp | `npm run ci`, tức là tất cả |

`npm run lint` gồm hai phần. Biome tìm lỗi mã: biến thừa, thiếu phụ thuộc của hook, lỗi tiếp cận. `tools/modules.ts` kiểm tra ranh giới:

- Tệp nào cũng thuộc đúng một module.
- Chỉ import module đã khai báo, và chỉ qua cổng vào.
- Chỉ dùng thư viện ngoài đã khai báo.
- Không phụ thuộc vòng tròn, không khai báo thừa.
- Mỗi lớp CSS có một chủ, mã màu chỉ nằm ở `ui`.
- Không import lời giải của SDK hay ngân hàng câu ôn.

## Viết mã

- Tên hàm, biến, tệp bằng tiếng Anh. Chú thích và câu chữ bằng tiếng Việt.
- Chú thích nói vì sao, không nhắc lại mã làm gì.
- Phần tính toán viết thành hàm thuần và có kiểm thử. Thành phần React chỉ vẽ và nối.
- Câu chữ để trong `text.ts` của module, không viết thẳng trong thành phần.
- Xưng hô: tiểu học và THCS là "em", THPT là "bạn" và "mình". Lấy qua `useVoice`.
- Gặp chỗ tài liệu không nói tới: chọn cách đơn giản nhất, ghi vào `DECISIONS.md`.
