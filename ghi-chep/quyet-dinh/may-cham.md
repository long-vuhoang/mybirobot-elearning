# Quyết định: máy chấm

Mới nhất ở dưới cùng. Mục lục: [DECISIONS.md](../../DECISIONS.md).

## Máy chấm chịu được code phá

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Kênh với tiến trình chạy code học sinh | Kênh riêng ở `apps/grader/src/channel.ts`, không dùng `fork` và `process.send`. Khác bản gốc trong `reference/sdk` | Một dòng `process.send(null)` hoặc vài byte rác làm tắt cả máy chấm. Node ném lỗi khi tự giải mã tin nên không bắt được |
| Mã hóa tin | `node:v8`, không dùng JSON | JSON đổi `NaN` thành `null`, khi đó SDK lấy giá trị mặc định và bài sai có thể thành đạt |
| Lệnh gọi liền nhau | Gửi chung một lần | Trước đó cùng một bài quên `await` được chấm lúc báo lỗi, lúc không |
| Máy chấm hỏng | `regrade` ném lỗi, không trả kết quả | Không mở được tiến trình con là lỗi của máy, không tính cho học sinh. Nơi gọi để bài đó chấm lại |

## M4: máy chấm

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Container cho code học sinh | Mỗi lần chạy một container mới, xong là xóa | Dùng chung thì bài này nhìn thấy hoặc phá được bài kia. Mở một cái mất 0,35 giây, và cái cho lần chạy sau được mở sẵn |
| Bài 2D viết code | Container gửi ra danh sách điểm thưởng, máy chấm huấn luyện lại bằng danh sách đó | `docs/08` cũ định nhận mạng nơ-ron, nhưng mạng thì bịa được. Điểm thưởng vốn do học sinh quyết định nên có bịa cũng không được lợi |
| Kênh với container | JSON theo dòng, tự viết cách ghi `NaN` | `v8.deserialize` không nên dùng với dữ liệu không tin được, và hai phiên bản Node có thể không đọc được của nhau |
| Máy chấm hỏng | Bài về lại hàng, thử tới 5 lần rồi giữ sao tạm | Docker tắt không phải lỗi của học sinh |
| Tiến trình chấm chết | Tiến trình chính trả bài về hàng ngay. Cả máy chết thì sau 5 phút bài tự về | Chỉ dựa vào hạn khóa thì học sinh phải chờ 5 phút |
| XP của sao | Tính vào lúc nộp, không phải lúc chấm | Nộp tối Chủ nhật thì thuộc về tuần cũ, dù máy chấm chậm |
| Bộ đọc khối hỏng | Thử bằng chương trình mẫu trước khi kết luận bài sai | Nếu không, một lần nâng Blockly hỏng sẽ cho cả trường 0 sao mà không ai biết |
| Ảnh container | Không bao giờ tự tải | Ảnh phải do người vận hành chọn và tải sẵn |

## Máy chấm trên Cloudflare

Sơ đồ và số đo ở [docs/15](../../docs/15-dua-may-chu-len-mang.md).

| Việc | Đã chọn | Vì sao |
|---|---|---|
| Nơi chạy code học sinh | Mỗi lần một container riêng, không cùng container với máy chấm | Máy chấm giữ khóa cơ sở dữ liệu. Tài liệu của Cloudflare nói mọi tiến trình trong một container có quyền như nhau, nên nhốt bằng người dùng khác là không đủ |
| Cách nói chuyện với hộp | Vẫn là đầu vào và đầu ra chuẩn, nối qua một ống TCP | Chương trình trong hộp và cách chấm không phải sửa, nên kết quả không lệch. Ống tự điều tiết khi code gửi dồn dập |
| Báo hủy hộp | Đi đường điều khiển riêng, không dựa vào việc đóng ống | Code gửi lệnh mà không đọc trả lời thì ống nghẽn, tín hiệu đóng kẹt lại và hộp bị bỏ sót |
| Chương trình dừng, có mã thoát | Hỏi lại xem hộp còn chạy lệnh được không rồi mới kết luận | Cả hộp sập cũng ra mã 137. Bản đầu tin mã đó và chấm 0 sao oan cho một bài đúng |
| Mất hộp giữa chừng | Chạy lại trong hộp mới. Ba lần đều mất thì là tại code | Cứ trả bài về hàng thì ai cố làm sập máy sẽ được giữ sao tạm |
| Lúc nào bật, lúc nào tắt | Nộp bài hoặc hỏi lại bài chờ chấm thì bật, hết việc một phút thì tắt. Còn việc thì có chuông 30 giây một lần | Neon Free chỉ có 100 giờ máy mỗi tháng. Chuông để máy chấm chết thì vẫn có người bật lên |
| Máy chấm mới bật | Nhận lại ngay mọi bài đang bị giữ | Trên Cloudflare chỉ có một máy chấm, nên bài bị giữ là của máy vừa chết |
| Giới hạn trong hộp | Bỏ mọi quyền, không ghi tệp, tối đa 256 MB. Không đặt số tiến trình | Bản chạy thử của Cloudflare không chặn bộ nhớ, bài thử chiếm bộ nhớ từng ăn hết RAM của máy người dựng. Số tiến trình thì nhân Linux đếm chung giữa các hộp |
