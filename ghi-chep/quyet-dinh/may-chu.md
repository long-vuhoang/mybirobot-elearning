# Quyết định: máy chủ

Mới nhất ở dưới cùng. Mục lục: [DECISIONS.md](../../DECISIONS.md).

## M1: máy chủ và đăng nhập

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Khung API | Hono trên Node | Không kéo theo gói nào, gọi thẳng được trong kiểm thử mà không cần mở cổng |
| Truy vấn | Viết SQL thẳng bằng `postgres` | Lược đồ đã viết sẵn bằng SQL. Thêm một lớp ánh xạ là thêm một nơi phải sửa theo |
| Phiên | Đúng 8 giờ từ lúc đăng nhập, không gia hạn khi dùng | `docs/01` ghi 8 giờ. Máy dùng chung mà tự gia hạn thì phiên bỏ quên sống mãi |
| Bạn sau đăng nhập đè lên | Hủy phiên của bạn trước | Máy trường dùng chung |
| Đếm lần nhập sai | Ghi trước khi so mật khẩu, trong cơ sở dữ liệu | Đếm sau thì gửi 100 lần cùng lúc là lọt cả 100. Đếm trong bộ nhớ thì khởi động lại là mất |
| Tên không có thật | Cũng đếm, cũng khóa, cũng băm một lần | Nếu khác đi thì dò được tên nào có thật |
| Dò mật khẩu cũ ở màn đổi mật khẩu | Đếm riêng với đăng nhập | Kẻ ngồi vào máy bỏ quên không khóa được đường đăng nhập của chủ tài khoản |
| Sai mật khẩu trả mã 400, không phải 401 | `INVALID` | `401` để dành cho "phiên đã hết", web gặp nó thì mời đăng nhập lại |
| Mật khẩu mới | Từ 8 tới 200 ký tự, phải khác mật khẩu cũ | Bắt đổi ở lần đầu mà cho đặt lại y cũ thì vô nghĩa |
| Tài khoản mẫu | Chỉ thêm khi cơ sở dữ liệu chưa có trường nào | Mật khẩu mẫu nằm trong mã nguồn, không được lọt vào nơi có học sinh thật |
| `api` dùng `scoring` | Lấy cấp học theo khối lớp | M2 cũng cần gói này để tính XP |

## M2: tiến độ và XP trên máy chủ

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Nhận ra lượt gửi trùng | Cùng học sinh, bài, câu và giờ trả lời | Web gửi lại y nguyên lô cũ. Không phụ thuộc vào việc web có nhớ khóa hay không |
| `Idempotency-Key` | Nhớ cả câu trả lời, giữ bảy ngày | Chỉ bỏ qua lượt trùng thì lần gửi lại nhận về 0 XP, màn kết thúc báo sai |
| Đồng hồ máy học sinh | Tin trong bảy ngày gần nhất, ngoài khoảng đó dùng giờ máy chủ | Máy trường hay sai giờ. Bảy ngày đủ cho học ở nhà lúc mất mạng |
| Lượt sai cũ hơn tới muộn | XP đã cộng thì giữ | `docs/03`: không lấy lại XP đã cộng |
| Bài đã mở | Xong một bài thì ghi luôn một dòng cho bài sau | `docs/06`: bài đã mở không khóa lại, kể cả khi máy chấm đưa bài trước về 0 sao |
| Nhiều bài cùng mở | Đều có trạng thái `current` | `contracts` chưa có trạng thái riêng. Web chỉ dựa vào `next` để biết bài đang học |
| Bản duyệt | Biến `SHOW_DRAFTS=1` cho hiện chương chưa đủ nội dung và bỏ qua bài chưa có màn | Giống bản duyệt của web. Mặc định tắt, vì bật lên là tự báo xong được bài thực hành |
| Nội dung | `api` đọc bằng `tools/public-content.ts` | Phiên bản nội dung phải trùng từng ký tự với web |
| Nhiều yêu cầu cùng lúc của một học sinh | Làm lần lượt | Hai tab học cùng bài thì XP không bị cộng hai lần |

## M3: web nối máy chủ

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Bản nào dùng máy chủ thật | Bản phát hành và bản mới `may-chu`. Bản dùng thử giữ dữ liệu giả | Chủ dự án xem giao diện mà không phải bật gì. Bản phát hành không mang theo dữ liệu giả |
| Cất trước, gửi sau | Mọi lượt trả lời vào IndexedDB rồi mới gửi | Cất khi gửi hỏng thì đóng tab đúng lúc đang gửi là mất |
| XP lúc mất mạng | Web tự ước lượng để số vẫn nhảy, có mạng thì lấy số của máy chủ | Đứng im thì học sinh tưởng hỏng |
| Hoàn thành bài lúc mất mạng | Báo và cho thử lại, đồng thời tự hoàn thành khi có mạng | Máy chủ mới xét được đã qua bài chưa |
| Nộp bài thực hành lúc mất mạng | Báo để bấm lại, không tự nộp sau | Học sinh cần thấy kết quả ngay. Bài làm còn trong bản nháp |
| Việc bị máy chủ từ chối hẳn | Bỏ khỏi hàng | Giữ lại thì chặn mọi việc phía sau mãi mãi |
| Trang đăng nhập wifi của trường | Coi như mất mạng | Nó trả HTML với mã 200, đọc nhầm là hỏng cả màn |
| Dấu chờ mạng | Biểu tượng ở thanh trên, có chữ khi màn đủ rộng | `docs/05`: màn học không có gì ngoài bài học |
| Nút lớp mẫu ở bản `may-chu` | Web tự đổi sang mật khẩu mẫu của máy chủ | Bấm là vào, không phải gõ. Bản phát hành không có đoạn này |

## M5: hiện sao chính thức

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Lúc đang chấm | Hiện sao tạm, không bắt chờ | `docs/02`: máy chấm hỏng thì học sinh vẫn học và nộp bài |
| Nơi hỏi kết quả | `web/data`, không gắn với màn | Rời màn Kết quả rồi thì sao và XP ở Lộ trình vẫn phải cập nhật |
| Nhịp hỏi | Sau 2, 5, 10 giây, rồi thưa dần tới mỗi phút | `docs/02`. Máy chấm tắt cả buổi thì cũng không gọi dồn |
| Sao đổi | Bỏ danh sách số đo, thay bằng câu nói vì sao | Các số đó là của máy học sinh, để cạnh số sao mới thì mâu thuẫn |
| Còn 0 sao khi đang ở màn kết thúc | Quay về màn Kết quả | "Xong bài rồi!" không còn đúng |
| Màn lên hạng | Chỉ xét khi đã chấm xong | XP chưa chấm thì chưa có trong bảng, trừ đi sẽ ra một hạng cũ không có thật |
| Máy chấm chịu thua (`failed`) | Giữ sao tạm, không báo gì | Không phải lỗi của học sinh |
| Bản dùng thử | Lần hỏi đầu báo đã chấm xong với đúng số sao | Để xem được dòng Đang chấm lại mà không cần máy chủ |

## M3b: đặt mật khẩu lần đầu

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Chặn ở đâu | Cả màn lẫn API | Chỉ chặn ở màn thì gọi thẳng API là lách được |
| Hỏi lại mật khẩu được phát | Vừa đăng nhập thì không, tải lại trang thì có | Học sinh lớp 5 vừa gõ xong mà phải gõ lần nữa thì dễ nản. Web chỉ nhớ trong trang, không cất vào bộ nhớ trình duyệt |
| Nhập hai lần | Có | Gõ nhầm là phải nhờ thầy cô đặt lại |
| Nút đăng xuất | "Không phải Hà My? Đăng xuất" | Lấy nhầm tờ giấy của bạn thì phải biết trước khi đặt mật khẩu |
| Chỗ đặt mã | `web/screens/login`, `web/app` đưa nó ra trước mọi màn | Đổi xong thì địa chỉ đang mở hiện ra luôn |
| Mật khẩu ở bản dùng thử | Quản lý như máy chủ thật, chỉ cất mã băm. Ba nút lớp mẫu vào thẳng, không cần mật khẩu | Trước đây nhận mọi mật khẩu, nên chủ dự án thử đổi mật khẩu mà thấy như không đổi được |

## S1 tới S5: đưa lên Cloudflare

Cách chạy và số đo ở [docs/15](../../docs/15-dua-may-chu-len-mang.md).

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Viết lại API thành Worker thuần | Không, chạy nguyên API trong container | Băm mật khẩu Argon2 cần thư viện dịch sẵn và nhiều CPU. Viết lại là phải kiểm lại toàn bộ luật tài khoản |
| Cách bật container | `durable_object`, tự viết phần trông coi | Cách `default` và lớp `Container` có sẵn đã bị Cloudflare khai tử |
| Số container | Một | Đủ cho 500 em. Nhiều container thì mỗi cái mở thêm kết nối tới cơ sở dữ liệu |
| Cỡ | 4 nhân, 1 GB | Nút thắt là băm mật khẩu. 1 nhân thì có em chờ 22 giây, quá 15 giây web chờ. CPU tính tiền theo phần dùng thật nên nhiều nhân không đắt hơn |
| Gọi hỏng giữa chừng | Xem dữ liệu thì tự gọi lại một lần, ghi dữ liệu thì trả 503 | Yêu cầu ghi có thể đã làm xong rồi mới đứt. Web giữ bài và tự gửi lại kèm mã chống trùng |
| Câu trả lời trống (204) | Giữa Worker và container thì kèm một chữ, Worker bỏ đi trước khi về trình duyệt | Lỗi của Cloudflare, [workerd#7597](https://github.com/cloudflare/workerd/issues/7597): chạy thử thì yêu cầu kế tiếp bị đứt, có người đo trên bản thật thấy bị giữ lại vài chục giây. Tìm ra khi đo 500 em |
| Đường dẫn không có tệp | Mở màn thì trả trang chủ, xin tệp thì 404 | Cách có sẵn của Cloudflare trả trang chủ cho cả tệp thiếu, kèm lệnh lưu một năm. Máy còn mở bản cũ sẽ giữ nhầm |
| Hạn mức theo địa chỉ mạng | 1.200 lần đăng nhập và 20.000 yêu cầu mỗi phút | Cả trường ra mạng bằng một địa chỉ. Chặn dò mật khẩu từng tài khoản là việc của API |
| Tắt khi vắng | Sau 20 phút | Ban đêm không ai học thì không trả tiền |
