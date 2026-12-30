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

## Vì sao phiên 2026-12-30 nhiều lỗi, và cách tránh

Đọc trước khi sửa giao diện. Phần lớn lỗi do chủ dự án tìm ra trên iPhone thật, sau khi mọi kiểm thử đã xanh.

**Gốc chung:** web được thiết kế và kiểm thử cho máy tính, còn điện thoại chỉ được kiểm "không tràn ngang". Kiểm thử chạy bằng Chrome trên máy tính nên không thấy được giới hạn của iPhone. Nhiều yêu cầu dồn vào một nhánh (`viec/ban-xoay-am-thanh`, 139 tệp), nên lỗi lộ ra muộn và sửa chỗ này đụng chỗ kia.

| Lỗi gì (What) | Vì sao (Why) | Tránh thế nào (How) |
|---|---|---|
| iPhone không mở được Playground và phòng 3D, web lại báo mất mạng | Bộ chạy policy xin sẵn 4 GB bộ nhớ, iOS từ chối, máy tính thì không. Mọi lỗi đều dùng chung câu "Kiểm tra mạng" nên che mất nguyên nhân | Thêm thư viện WASM thì xem nó xin bao nhiêu bộ nhớ. Màn báo lỗi phải nói đúng nguyên nhân kèm mã lỗi. Giữ `iphone.test.ts`, nó đóng giả giới hạn này |
| Tải lại `/playground` thì iPhone hỏi tải tệp về | Chỉ thử trên cấu hình tự viết, còn chủ dự án đăng bằng cách kéo thả, nơi không có cấu hình đó | Thử đúng cách mà người dùng sẽ đăng. Hỏi cách đăng trước khi viết hướng dẫn |
| Nút che hết đáp án khi cầm dọc | Kiểm thử đo ở 390 × 800 và chỉ xem có tràn ngang không. iPhone thật chỉ còn khoảng 660 px chiều cao vì có thanh trình duyệt | Đo ở 393 × 660, 780 × 340, 667 × 320, 360 × 600 và 490 × 361. Đo bốn điều: không đè nhau, không ra ngoài màn, bấm trúng được, không phải cuộn mới thấy nút chính |
| Cần gạt phải bị cắt, cột khối đè lên robot khi cuộn, robot nhỏ lại sau khi xoay máy | Chỉ chụp ảnh ở trạng thái đẹp nhất: đã bật điện, chưa cuộn, chưa xoay máy | Với mỗi màn, xem đủ: lúc mới vào, lúc bị khóa, đã cuộn xuống, đã xoay máy, và lúc hỏng |
| Thanh trên cùng trôi ra ngoài, không kéo về được | Khớp với hai thói quen của Safari: tự phóng to khi chạm ô chữ dưới 16 px, và giữ chỗ cuộn cũ khi đổi màn. Chrome không như vậy nên không tái hiện được, đây là suy luận. Sửa xong thì chủ dự án báo hết | Ô chữ trên màn cảm ứng từ 16 px. Màn cao đúng một màn thì ghim lại. Nút thoát và gợi ý luôn dính trên cùng |
| Mũi tên cuốn khung robot làm ngược ý | Yêu cầu hiểu được hai cách, và đã làm luôn theo cách mình đoán | Hiểu được hai cách thì hỏi một câu, hoặc nói rõ mình hiểu thế nào trước khi làm |
| Sửa cho màn này thì hỏng cỡ khác: thanh trên cùng ở 320 px, nút khi nằm ngang | Luật điện thoại viết thêm ở cuối tệp css nên đè lên luật cũ. Máy nhỏ nằm ngang khớp cả luật dọc lẫn luật ngang | Dùng `orientation` khi luật chỉ dành cho một chiều. Sửa css điện thoại thì chạy cả `phone.test.ts` và `mailbox.test.ts` |
| Quay nhanh hơn làm trò Sân bóng gần như không ghi bàn được | Một con số dùng chung cho nhiều trò, chỉ đo ở trò đua | Đổi số trong `game/play/src/rules/throttle.ts` thì chạy `rules.test.ts`. Đỏ thì đo lại, đừng nới kiểm thử |
| Phím bấm đúng lúc ván bắt đầu bị nhả mất | Nhả phím bằng `useEffect` nên chậm một nhịp. Lúc đầu tưởng là kiểm thử chập chờn vì chạy riêng thì đạt | Dọn trạng thái theo màn thì dùng `useLayoutEffect`. Một bài hỏng hai lần liền thì tìm nguyên nhân, không chạy lại cho tới khi xanh |
| Kiểm thử cuộn cho kết quả sai | Lệnh cuộn có sẵn của Chrome không cuộn được trang có vùng ghim, trong khi chạm thật thì cuộn được | Giả ngón tay bằng `Input.dispatchTouchEvent`, như hàm `swipe` trong `phone.test.ts` |

**Trước khi nói "xong" một việc có giao diện:** chạy `phone.test.ts`, tự xem ảnh ở ít nhất một cỡ dọc và một cỡ ngang, và nói rõ phần nào chưa thử trên máy thật.

## Viết mã

- Tên hàm, biến, tệp bằng tiếng Anh. Chú thích và câu chữ bằng tiếng Việt.
- Chú thích nói vì sao, không nhắc lại mã làm gì.
- Phần tính toán viết thành hàm thuần và có kiểm thử. Thành phần React chỉ vẽ và nối.
- Câu chữ để trong `text.ts` của module, không viết thẳng trong thành phần.
- Xưng hô: tiểu học và THCS là "em", THPT là "bạn" và "mình". Lấy qua `useVoice`.
- Gặp chỗ tài liệu không nói tới: chọn cách đơn giản nhất, ghi vào `DECISIONS.md`.
