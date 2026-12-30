# UI: quy tắc chung

Mục lục và cách đọc số đo: [docs/05](../05-ui-ux.md).

## Nguyên tắc

1. Mỗi màn có một việc chính và một nút chính.
2. Phản hồi hiện ngay tại chỗ, ở dải dưới cùng, không dùng hộp thoại che màn hình.
3. Sai là chuyện bình thường: màu cam ấm, không dùng màu đỏ báo lỗi, không trừ điểm. Sai thì chỉ có tiếng bụp mềm, trầm, không giật mình. Đúng thì có tiếng chuông ngắn.
4. Màu có nghĩa. Một đại lượng hoặc một chương giữ một màu ở mọi nơi.
5. Trong bài lý thuyết, các lựa chọn luôn trung tính. Màu không được gợi ra đáp án.
6. Hình dạng, chữ và màu phải là của MyBiRobot. Bố cục có tham khảo Brilliant, nhưng không dùng logo, phông, hình vẽ, bảng màu hay câu chữ của họ.

## Màu

Dùng `reference/ui/tokens.css`. Không viết mã màu trực tiếp trong thành phần.

**Nền tối là mặc định** và chỉ có một màu thương hiệu xanh ngọc, cộng cam cho lực và vàng cho sao.

**Nền sáng có thêm các nhóm màu sau:**

| Nhóm | Màu | Dùng ở đâu |
|---|---|---|
| Chương | 1 xanh ngọc, 2 xanh dương, 3 tím, 4 hồng, 5 cam. Chương 6 quay lại 1 | Thẻ bài đang học, ô chứa hình của chương, dòng bài, đoạn tương ứng trên thanh tiến độ, tiêu đề chương và đường nối ở Lộ trình |
| Loại bài | Tất cả xanh ngọc, Lý thuyết xanh dương, 2D tím, 3D cam | Nút lọc ở Trang chủ |
| Đại lượng | Lực cam, khoảng cách xanh dương, mô-men tím | Hình tương tác, công thức, thanh kéo, thanh mô-men |
| Khối lệnh | Khởi động xanh lá, đi xanh dương, xoay tím | Phòng 3D |
| Phần thưởng | Hướng lên xanh dương, quay nhanh tím, dùng lực cam | Thanh trượt và thẻ ở bài con lắc |
| Kiểm định | Xanh lá từ 9 lần, vàng từ 1 đến 8, đỏ nhạt 0 lần | Bảng kiểm định |

Cách làm: đặt `data-hue="2"` lên thẻ bao của chương, bên trong dùng `--hue`, `--hue-tint`, `--hue-text`. Ở nền tối, các biến này đều trỏ về màu thương hiệu, nên thành phần không cần biết đang ở nền nào.

Nút chính luôn là màu thương hiệu ở cả hai nền. Các cặp chữ và nền sáng đã đo, đều đạt tương phản từ 4,5 trở lên.

## Chữ và khoảng cách

| Dùng cho | Cỡ, dòng, độ đậm |
|---|---|
| Tên web | Space Grotesk 24, 700. Màn đăng nhập: 38. Không có hình logo |
| Tiêu đề trang | 24 / 30, 700 |
| Tên bài ở thẻ đang học | 26, 700. Lớp 5: 30 |
| Tiêu đề mục | 20 / 25, 700 |
| Câu hỏi trong bài | 21, 700. Lớp 5: 28 |
| Chữ thường | 16 / 24. Lớp 5 trong bài học: 18 |
| Chữ phụ | 14 |
| Code | JetBrains Mono 14 |

Khoảng cách theo bội số của 4. Bo góc: ô nhập 8, bảng nhỏ 12, lựa chọn 16, dòng bài 22, thẻ và khung 24, khung nổi ở Lộ trình 36, nút 54. Vùng bấm tối thiểu 44 × 44 px.

## Thành phần

| Thành phần | Số đo và trạng thái |
|---|---|
| Nút chính | Cao 48, bo 54, nền `--brand`, bóng dưới 4 px `--brand-deep`. Bấm: lún 3 px, mất bóng. Khóa: nền `--track`, chữ `--text-faint` |
| Nút phụ | Cao 48, viền 2 px `--line-strong`, bóng dưới 3 px |
| Nút tròn | 44 × 44, chỉ có biểu tượng, luôn có `aria-label` |
| Thanh trên | Cao 64, dính trên cùng. Trái: tên web, Trang chủ, Lộ trình, Xếp hạng, Playground. Phải: ngọn lửa chuỗi ngày học, lớp, Tài khoản, nút sáng/tối, theo đúng thứ tự này. Mục đang mở có gạch dưới 3 px. Playground chưa mở thì biểu tượng có thêm ổ khóa nhỏ, vẫn bấm vào được |
| Thẻ lọc bài | Hàng trên lọc theo loại bài. Hàng dưới lọc theo chủ đề: Học tăng cường, Lập trình, Lực và động cơ, Thăng bằng, Điều khiển, Khớp và cơ thể. Chỉ hiện chủ đề mà cấp đó có bài. Hai hàng ghép được với nhau, bấm lần nữa thì bỏ lọc. Bài nào thuộc chủ đề nào ở `web/screens/home/topics.ts` |
| Thẻ chương | Viền 2 px, bo 24. Bấm cả dòng để mở hoặc đóng. Mỗi lúc mở một chương |
| Dòng bài | Cao tối thiểu 74, bo 22, nền `--hue-tint`. Đã xong có dấu tích và nút Ôn lại, đang học có nút Học tiếp, chưa mở thì hình mờ một nửa |
| Rê chuột vào bài | Ở mọi nơi có bài học: chữ chuyển vàng (`--star`, nền sáng dùng vàng sẫm), viền vàng tỏa hào quang nhạt dần. Ở Lộ trình thì tỏa theo hình ngôi sao. Chọn bằng bàn phím cũng vậy |
| Khung mô tả bài | Rộng tối đa 340, hình 16:10. Màn từ 1280 px nằm cạnh ngăn xếp, hẹp hơn thì đè lên bài bên dưới |
| Hộp hỏi thoát | Rộng 440. Nút Học tiếp được chọn sẵn, phím Esc và bấm ra ngoài là ở lại |
| Thanh tiến độ lộ trình | Chia đoạn theo chương, độ dài theo số bài, cách nhau 4 px |
| Ngôi sao mốc học | Xem mục Lộ trình |
| Vạch bước | Mỗi bước một viên 18 × 12, bước hiện tại 22 × 12 có vòng ngoài |
| Lựa chọn | Cao tối thiểu 58, viền 2 px, bo 16 |
| Dải phản hồi | Dưới cùng. Đúng `--ok-bg`, thử lại `--retry-bg`, gợi ý `--brand-tint`. Có `aria-live="polite"` |
| Thanh trượt | Rãnh 8 px, núm 32 px |
| Bóng đèn trong phòng thực hành | Cạnh nút đổi nền. Bấm ra bảng viền vàng rộng 360, hai nấc: câu chỉ hướng nghĩ, rồi câu cụ thể hơn. Phím Esc hoặc dấu X là đóng, mở lại vẫn ở nấc cũ. Không trừ sao hay XP |
| Nút Qua bài | Chỉ tài khoản demo ở bản dùng thử, trong bài 2D, 3D và kiểm định. Viền đứt, nằm cạnh bóng đèn. Điện thoại thì còn hình mũi tên |
| Khung phòng thực hành | Viền 2 px `--line-strong`, bo 24, cách nhau 10 px |

## Tiếp cận

- Dùng được toàn bộ bằng bàn phím. Viền focus 3 px `--brand-text`, cách 3 px.
- Hình tương tác có `role="img"` và nhãn đọc được giá trị hiện tại, ví dụ "Vật cách khuỷu 25 cm, mô-men 5 N·m".
- Không chỉ dùng màu để báo đúng, sai: luôn kèm biểu tượng và chữ.
- Tôn trọng `prefers-reduced-motion` và lựa chọn Bớt chuyển động: bỏ chuyển động, hiện ngay kết quả cuối.
- Cỡ chữ Lớn phóng nội dung 1,14 lần.

## Câu chữ

Tiểu học và THCS gọi học sinh là "em". THPT gọi là "bạn", học sinh tự xưng "mình". Không ghi gạch chéo. Nút là động từ: Học tiếp, Kiểm tra, Chạy, Huấn luyện, Nộp bài. Số thập phân dùng dấu phẩy, hàng nghìn dùng dấu chấm. Đơn vị có dấu cách trước: 25 cm, 5 N·m. Không viết tắt. Không dùng dấu chấm than, trừ khi học sinh đạt.

## Khác biệt có chủ đích giữa template và bản thật

Template là bản mẫu để duyệt hình, nên có những chỗ giả. Bản thật làm như cột phải.

| Template | Bản thật |
|---|---|
| Khung 3D phát lại lần chạy ghi sẵn | Chạy SDK trực tiếp trong trình duyệt |
| Bốn khối cố định, có nút "Bỏ khối" | Vùng ghép khối Blockly, kéo thả |
| Tab "Bản đã sửa" ở màn viết code | Bỏ, vì đó là đáp án. Chỉ còn trình soạn code |
| Bài lý thuyết xong thì sang màn Kết quả | Sang màn kết thúc rồi về Lộ trình, ngôi sao chuyển vàng, bài kế tiếp được chọn |
| Bấm ngôi sao đã xong chỉ có nút Về bài đang học | Có thêm nút Ôn lại |
| Con lắc huấn luyện ngay trong trang | Huấn luyện trong Worker |
| Con lắc THCS và THPT hiện sẵn kết quả mẫu | Mở bài thì chưa huấn luyện, dải đáy ghi "Đặt phần thưởng rồi bấm Huấn luyện" |
| Nền và cỡ chữ mất khi tải lại | Lưu theo tài khoản |
