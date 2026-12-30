# MyBiRobot Học

Bạn là AI tiếp tục dựng web và soạn bài học robot humanoid cho học sinh lớp 5, THCS và THPT. Dự án đang làm dở, không bắt đầu lại từ đầu.

## Bắt đầu phiên làm việc

1. Đọc tệp này, rồi [STATUS.md](STATUS.md): đang ở đâu, việc tiếp theo là gì.
2. Đọc [ARCHITECTURE.md](ARCHITECTURE.md): mã chia module thế nào, thêm thứ gì thì sửa ở đâu.
3. Đọc [CONTRIBUTING.md](CONTRIBUTING.md): cách làm việc, khi nào phải xin duyệt, chạy kiểm tra gì.
4. Đọc tệp `docs/` ứng với việc sắp làm, theo bảng bên dưới. Gặp tệp mục lục thì chỉ mở tệp con đúng việc, đừng đọc hết.

**Ràng buộc quan trọng nhất:** mỗi việc chỉ sửa trong một module. Phải đụng tới module khác hoặc module dùng chung thì dừng lại, xin chủ dự án duyệt trước.

## Bạn dựng gì

Khung web: đăng nhập, trang chủ, lộ trình, trình phát bài lý thuyết, phòng thực hành 2D, phòng thực hành 3D nối với `mybirobot_sdk`, màn kiểm định policy, bài ôn, tính điểm, tài khoản, và phần cho giáo viên. Chủ dự án cũng giao bạn soạn nội dung bài học, để trong tệp JSON theo khuôn ở `docs/04`.

## Bạn không dựng gì

- Policy. Dự án cung cấp sau. Web chỉ có chỗ cắm.
- Bài mới trong SDK, điều khiển robot thật, học sinh nộp policy, thanh toán.

## Tài liệu theo việc

| Tệp | Trả lời câu hỏi |
|---|---|
| [docs/01-pham-vi-va-quyet-dinh.md](docs/01-pham-vi-va-quyet-dinh.md) | Cái gì đã chốt, vì sao, cái gì còn chờ |
| [docs/02-kien-truc.md](docs/02-kien-truc.md) | Hệ thống gồm những phần nào, chạy ở đâu, nối với nhau thế nào |
| [docs/03-du-lieu-va-api.md](docs/03-du-lieu-va-api.md) | Bảng dữ liệu, API, tài khoản do trường cấp |
| [docs/04-khuon-noi-dung.md](docs/04-khuon-noi-dung.md) | Một bài học trông như thế nào dưới dạng dữ liệu |
| [docs/05-ui-ux.md](docs/05-ui-ux.md) | Mục lục giao diện. Mỗi nhóm màn một tệp trong `docs/05-ui-ux/` |
| [docs/06-luong-hoc-va-cham-diem.md](docs/06-luong-hoc-va-cham-diem.md) | Trạng thái khi học, mở bài, sao, điểm chương |
| [docs/07-thuc-hanh-2d.md](docs/07-thuc-hanh-2d.md) | Con lắc và xe đẩy học bằng mạng nơ-ron trên CPU |
| [docs/08-sdk-va-policy.md](docs/08-sdk-va-policy.md) | Nối `mybirobot_sdk`, chấm lại, gói policy |
| [docs/09-ke-hoach-dung.md](docs/09-ke-hoach-dung.md) | Dựng theo thứ tự nào, xong là khi nào |
| [docs/12-nhat-ky-ticket.md](docs/12-nhat-ky-ticket.md) | Mục lục những việc đã làm xong, để tra khi cần |
| [docs/13-tai-khoan-va-quan-tri.md](docs/13-tai-khoan-va-quan-tri.md) | Tạo và quản lý tài khoản, nhập Excel, màn quản trị trường: luật và việc A1 tới A24 |
| [docs/14-huong-dan-quan-tri.md](docs/14-huong-dan-quan-tri.md) | Hướng dẫn một trang cho quản trị trường, viết cho thầy cô chứ không phải cho AI |
| [docs/15-dua-may-chu-len-mang.md](docs/15-dua-may-chu-len-mang.md) | Máy chủ thật đặt ở đâu, thử trên máy, cách đăng, hỏng thì sao |
| [docs/16-do-hieu-qua.md](docs/16-do-hieu-qua.md) | Đo hiệu quả học tập, phiếu ý kiến cuối chương, màn cho nhà trường: phiếu riêng của trường: luật và việc E1 tới E19 |
| [DECISIONS.md](DECISIONS.md) | Mục lục quyết định khi dựng. Mỗi phần một tệp trong `ghi-chep/quyet-dinh/` |
| [ghi-chep/de-sai/](ghi-chep/de-sai/) | Chỗ dễ sai khi sửa giao diện, và khi sửa mô phỏng, robot, Playground |

`reference/` có:

| Thư mục | Có gì |
|---|---|
| `reference/contracts.ts` | Mọi kiểu dữ liệu của web, API, nội dung và policy |
| `reference/content/` | Lộ trình 74 bài, 9 bài mẫu, nguồn lý thuyết theo chương, `validate.mjs` kiểm tra nội dung |
| `reference/scoring/` | Công thức điểm, có kiểm thử |
| `reference/lab2d/` | Bản đầu dùng bảng Q, đã được thay |
| `reference/sdk/` | Chấm lại bài ở máy chủ, quét độ bền policy |
| `reference/policies/` | Gói policy mẫu cho policy đi bộ có sẵn |
| `reference/db/schema.sql` | Lược đồ PostgreSQL |
| `reference/ui/` | `tokens.css`, ảnh 29 màn, hình minh họa, mã nguồn các màn mẫu |

`reference/` là bản gốc lúc bắt đầu dự án, chỉ để đối chiếu. Bản đang dùng nằm ở `packages/`, `content/`, `policies/` và `apps/`. SDK đã có sẵn ở `packages/` và `sdk/`.

## Luật không được phá

1. Khi hai chỗ nói khác nhau, theo thứ tự: `docs/01`, `packages/contracts/src/types.ts`, các tệp `docs` còn lại, ảnh màn hình, mã nguồn màn mẫu.
2. Bài lý thuyết phải dựa trên nguồn có thật và ghi vào `sources`, không viết cho có để lấp chỗ trống. Bài chưa có nội dung thì ẩn cả chương chứa nó.
3. Không sửa trực tiếp trong các gói của SDK. Việc cần SDK đổi thì ghi vào `SDK-CHANGES.md` và chờ duyệt.
4. Code học sinh chỉ chạy trong Worker riêng ở trình duyệt, và trong tiến trình cách ly ở máy chủ. Không bao giờ chạy trong trang chính hay trong tiến trình API.
5. Điểm chính thức luôn do máy chủ tính lại. Số trình duyệt gửi lên chỉ để hiện tạm.
6. Đáp án của bài ôn chương không được gửi xuống trình duyệt.
7. Không chấm điểm bằng phần thưởng do học sinh viết. Chấm bằng thước đo riêng.
8. Lớp 5 không bao giờ thấy điểm số. XP không phải điểm số: chủ dự án cho lớp 5 thấy XP và bảng xếp hạng, xem `docs/01`.
9. Màn học không có gì ngoài bài học: không thông báo, không quảng bá, không số đếm người học, không chuỗi ngày học. Riêng số XP nhảy ở góc màn được phép. Âm thanh phản hồi khi chọn, đúng, sai, sang câu thuộc về bài nên được phép.
10. Mỗi việc chỉ sửa trong một module. Lan sang module khác, sửa module dùng chung hoặc sửa cổng vào thì phải được chủ dự án duyệt trước, cách làm ở `CONTRIBUTING.md`.
11. Màn nào ghi "chưa có thiết kế" thì ghép từ thành phần có sẵn, gửi ảnh cho người duyệt, được duyệt mới làm tiếp.

## Cách làm việc

Làm lần lượt từng giai đoạn trong `docs/09`. Cuối mỗi giai đoạn: chạy hết kiểm thử, chụp ảnh các màn vừa làm ở nền tối và nền sáng, đặt cạnh ảnh trong `reference/ui/man-hinh`, ghi những chỗ khác nhau và lý do. Chỉ báo xong khi mọi tiêu chí của giai đoạn đó đạt.

Gặp chỗ tài liệu không nói tới: chọn cách đơn giản nhất không phá luật ở trên, ghi vào tệp đúng phần theo mục lục `DECISIONS.md`, rồi làm tiếp. Dừng lại hỏi khi lựa chọn đó ảnh hưởng tới điểm số, dữ liệu học sinh, hợp đồng dữ liệu, hoặc phải sửa ngoài module đang làm.
