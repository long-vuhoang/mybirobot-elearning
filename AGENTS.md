# MyBiRobot Học: knowledge để dựng web

Bạn là AI được giao dựng web và soạn bài học robot humanoid cho học sinh lớp 5-THCS và THPT. Tài liệu này là kiến trúc đã chốt, không phải mã nguồn của web. Đọc hết phần này trước khi viết dòng code đầu tiên.

## Bạn dựng gì

Khung web: đăng nhập, trang chủ, lộ trình, trình phát bài lý thuyết, phòng thực hành 2D , phòng thực hành 3D nối với `mybirobot_sdk`, màn kiểm định policy, bài ôn, tính điểm, tài khoản, và phần cho giáo viên. Chủ dự án cũng giao bạn soạn nội dung bài học, để trong tệp JSON theo khuôn ở `docs/04`.

## Bạn không dựng gì

- Policy. Dự án cung cấp sau. Web chỉ có chỗ cắm.
- Bài mới trong SDK, điều khiển robot thật, học sinh nộp policy, bảng xếp hạng, XP, thanh toán.

## Thứ tự đọc

| Tệp | Trả lời câu hỏi |
|---|---|
| [docs/01-pham-vi-va-quyet-dinh.md](docs/01-pham-vi-va-quyet-dinh.md) | Cái gì đã chốt, vì sao, cái gì còn chờ |
| [docs/02-kien-truc.md](docs/02-kien-truc.md) | Hệ thống gồm những phần nào, chạy ở đâu, nối với nhau thế nào |
| [docs/03-du-lieu-va-api.md](docs/03-du-lieu-va-api.md) | Bảng dữ liệu, API, tài khoản do trường cấp |
| [docs/04-khuon-noi-dung.md](docs/04-khuon-noi-dung.md) | Một bài học trông như thế nào dưới dạng dữ liệu |
| [docs/05-ui-ux.md](docs/05-ui-ux.md) | Từng màn, từng thành phần, màu, khoảng cách, câu chữ |
| [docs/06-luong-hoc-va-cham-diem.md](docs/06-luong-hoc-va-cham-diem.md) | Trạng thái khi học, mở bài, sao, điểm chương |
| [docs/07-thuc-hanh-2d.md](docs/07-thuc-hanh-2d.md) | Con lắc học bằng phần thưởng trên CPU |
| [docs/08-sdk-va-policy.md](docs/08-sdk-va-policy.md) | Nối `mybirobot_sdk`, chấm lại, gói policy |
| [docs/09-ke-hoach-dung.md](docs/09-ke-hoach-dung.md) | Dựng theo thứ tự nào, xong là khi nào |

`reference/` chứa phần đã chạy thử được, nên dùng lại thay vì viết lại:

| Thư mục | Có gì |
|---|---|
| `reference/contracts.ts` | Mọi kiểu dữ liệu của web, API, nội dung và policy |
| `reference/content/` | Lộ trình 74 bài, 9 bài mẫu, nguồn lý thuyết theo chương, `validate.mjs` kiểm tra nội dung |
| `reference/scoring/` | Công thức điểm, có kiểm thử |
| `reference/lab2d/` | Con lắc và Q-learning, có kết quả chuẩn để so |
| `reference/sdk/` | Chấm lại bài ở máy chủ, quét độ bền policy |
| `reference/policies/` | Gói policy mẫu cho policy đi bộ có sẵn |
| `reference/db/schema.sql` | Lược đồ PostgreSQL |
| `reference/ui/` | `tokens.css`, ảnh 29 màn, hình minh họa, mã nguồn các màn mẫu |

Bạn cần thêm kho `mybirobot_sdk` do dự án đưa riêng. Nó không nằm trong gói này.

## Luật không được phá

1. Khi hai chỗ nói khác nhau, theo thứ tự: `docs/01`, `packages/contracts/src/types.ts`, các tệp `docs` còn lại, ảnh màn hình, mã nguồn màn mẫu.
2. Bài lý thuyết phải dựa trên nguồn có thật và ghi vào `sources`, không viết cho có để lấp chỗ trống. Bài chưa có nội dung thì ẩn cả chương chứa nó.
3. Không sửa trực tiếp trong các gói của SDK. Việc cần SDK đổi thì ghi vào `SDK-CHANGES.md` và chờ duyệt.
4. Code học sinh chỉ chạy trong Worker riêng ở trình duyệt, và trong tiến trình cách ly ở máy chủ. Không bao giờ chạy trong trang chính hay trong tiến trình API.
5. Điểm chính thức luôn do máy chủ tính lại. Số trình duyệt gửi lên chỉ để hiện tạm.
6. Đáp án của bài ôn chương không được gửi xuống trình duyệt.
7. Không chấm điểm bằng phần thưởng do học sinh viết. Chấm bằng thước đo riêng.
8. Lớp 5 không bao giờ thấy điểm số.
9. Màn học không có gì ngoài bài học: không thông báo, không quảng bá, không số đếm người học, không chuỗi ngày học. Tiếng ting ting khi đúng là phản hồi của bài nên được phép.
10. Màn nào ghi "chưa có thiết kế" thì ghép từ thành phần có sẵn, gửi ảnh cho người duyệt, được duyệt mới làm tiếp.

## Cách làm việc

Làm lần lượt từng giai đoạn trong `docs/09`. Cuối mỗi giai đoạn: chạy hết kiểm thử, chụp ảnh các màn vừa làm ở nền tối và nền sáng, đặt cạnh ảnh trong `reference/ui/man-hinh`, ghi những chỗ khác nhau và lý do. Chỉ báo xong khi mọi tiêu chí của giai đoạn đó đạt.

Gặp chỗ tài liệu không nói tới: chọn cách đơn giản nhất không phá luật ở trên, ghi vào `DECISIONS.md`, rồi làm tiếp. Chỉ dừng lại hỏi khi lựa chọn đó ảnh hưởng tới điểm số, dữ liệu học sinh hoặc hợp đồng dữ liệu.

## Câu lệnh mở đầu cho phiên làm việc đầu tiên

> Đọc `AGENTS.md` và toàn bộ `docs/`. Tóm tắt lại phạm vi, kiến trúc và mười luật bằng lời của bạn trong một trang. Liệt kê những gì bạn còn thiếu để làm giai đoạn 0. Sau đó làm giai đoạn 0 trong `docs/09-ke-hoach-dung.md` và dừng lại báo cáo.
